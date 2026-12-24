/**
 * Restored main-branch UI for 视频脚本 / 直播脚本.
 *
 * The primary action executes through the host-owned `context.execution`
 * adapter and only backfills a completed result. Drafts are stored through the
 * injected `studioStorage` history controller; handing a draft to the official
 * conversation remains an explicit secondary action and never auto-sends.
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import type {
  StudioExecutionInput,
  StudioExecutionOutcome,
  StudioPageProps,
} from '../types.ts'
import {
  RestoredBody,
  RestoredColumnDivider,
  RestoredHeader,
  RestoredRoot,
  RestoredSelect,
  RestoredTopbarBind,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  StudioHistoryView,
  useStudioHistory,
  useStudioDeliveryHistoryFocus,
  type StudioHistoryEntry,
} from './shared/history.tsx'
import { StudioActionBar } from './shared/studio-ui.tsx'
import restoredCss from './shared/restored.css'
import scriptLabCss from './script-lab.css'
import { submitStudioAction } from '../studio-action.ts'
import { StudioToastStack } from './shared/StudioToast.tsx'
import { Icon } from './script-lab/icons.tsx'
import { TeleprompterOverlay } from './script-lab/teleprompter.tsx'
import {
  aiSourceFromOutcome,
  buildLiveChecklist,
  buildLiveCopyText,
  buildLiveDraftText,
  buildVideoCopyText,
  buildVideoDraftText,
  createInitialConfig,
  durationLabelOf,
  liveChecklistDone,
  liveDraftSummary,
  liveDraftTitle,
  liveReferenceText,
  nextLocalId,
  normalizeLiveDraft,
  normalizeVideoDraft,
  normalizeVideoSegments,
  paginateLiveChecklist,
  paginateLiveTimeline,
  pendingStatusLabel,
  pickScriptRef,
  resolveStructures,
  scriptRefDisplay,
  strengthText,
  timelinePageOfActive,
  videoDraftSummary,
  videoLengthLabel,
  videoLengthModeOf,
  videoDraftTitle,
  videoReferenceText,
} from './script-lab/model.ts'
import type {
  LiveScriptDraft,
  NoticeTone,
  PageView,
  PrompterItem,
  RestoredLiveProduct,
  RestoredLiveScriptStudioProps,
  RestoredLiveSegment,
  RestoredVideoScriptStudioProps,
  RestoredVideoSegment,
  ScriptDraftConfig,
  ScriptMode,
  VideoScriptDraft,
} from './script-lab/types.ts'
import { LiveResultHeader } from './script-lab/views/live-result.tsx'
import {
  LiveChecklistPanel,
  LivePrompterPanel,
  LiveTimelinePanel,
} from './script-lab/views/live-workspace.tsx'
import { ScriptInputForm } from './script-lab/views/input-form.tsx'
import { NoticeBar, RunNotice, type ScriptRunState } from './script-lab/views/notice.tsx'
import { ScriptViewTabs } from './script-lab/views/page-header.tsx'
import { ProcessPanel } from './script-lab/views/process-panel.tsx'
import {
  VideoBreakdownView,
  VideoResultHeader,
  type OutputTabOption,
  type ScriptOutputTab,
} from './script-lab/views/video-result.tsx'
import { VideoPhonePreview, VideoScriptRead, VideoStoryboard } from './script-lab/views/video-workspace.tsx'

export type {
  RestoredLiveProduct,
  RestoredLiveScriptStudioProps,
  RestoredLiveSegment,
  RestoredVideoScriptStudioProps,
  RestoredVideoSegment,
} from './script-lab/types.ts'

const RESTORED_PAGE_CSS = `${restoredCss}\n${scriptLabCss}`

/* ------------------------------------------------------------------ */
/* Execution helpers, draft snapshots and history persistence          */
/* ------------------------------------------------------------------ */

function scriptItems(outcome: StudioExecutionOutcome) {
  // EditableText commits only on blur; the current snapshot cannot see typing yet.
  if (typeof document !== 'undefined' && document.activeElement?.matches('.slr-editable')) {
    throw Error('正在编辑脚本，请在官方会话查看候选')
  }
  if (!outcome.items?.length || outcome.itemsTruncated) throw Error('缺少完整脚本候选')
  return outcome.items.map(item => {
    if (!item.text?.trim()) throw Error('脚本候选为空')
    return item.text
  })
}

interface ScriptPersistenceOptions<T> {
  readonly context: StudioPageProps['context']
  readonly actions: StudioPageProps['actions']
  readonly pageId: 'video-script' | 'live-script'
  readonly pageLabel: string
  readonly draftId: string
  readonly snapshot: T
  readonly snapshotJson: string
  readonly composing: boolean
  readonly normalize: (raw: unknown) => T
  readonly applyNormalized: (next: T) => void
  readonly titleOf: (data: T) => string
  readonly summaryOf: (data: T) => string
  readonly referenceTextOf: (data: T) => string
  readonly onWork: () => void
}

function useScriptPersistence<T>(options: ScriptPersistenceOptions<T>) {
  const {
    context, actions, pageId, pageLabel, draftId, snapshot, snapshotJson, composing,
    normalize, applyNormalized, titleOf, summaryOf, referenceTextOf, onWork,
  } = options
  const history = useStudioHistory<T>(context, pageId)
  const historyRef = useRef(history)
  historyRef.current = history
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ readonly json: string; readonly data: T } | null>(null)

  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote !== undefined && remote !== null && snapshotJson === initialSnapshotJsonRef.current) {
      const next = normalize(remote)
      applyNormalized(next)
      lastSavedJsonRef.current = JSON.stringify(next)
    } else if (remote !== undefined && remote !== null) {
      lastSavedJsonRef.current = ''
    } else {
      lastSavedJsonRef.current = snapshotJson
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, normalize, applyNormalized])

  const persistSnapshot = useCallback(async (
    json: string,
    data: T,
    source?: StudioHistoryEntry<T>['source'],
  ): Promise<boolean> => {
    if (savePendingRef.current) {
      queuedSnapshotRef.current = { json, data }
      return false
    }
    savePendingRef.current = true
    try {
      let currentJson = json
      let currentData = data
      let allOk = true
      for (;;) {
        const controller = historyRef.current
        if (controller.status !== 'ready' || controller.conflict) {
          allOk = false
          break
        }
        const ok = await controller.saveDraft(
          draftId, titleOf(currentData), currentData, summaryOf(currentData), source ?? { kind: 'manual' },
        )
        if (ok) lastSavedJsonRef.current = currentJson
        else allOk = false
        const queued = queuedSnapshotRef.current
        queuedSnapshotRef.current = null
        if (!ok || !queued || queued.json === lastSavedJsonRef.current) break
        currentJson = queued.json
        currentData = queued.data
      }
      return allOk
    } finally {
      savePendingRef.current = false
    }
  }, [draftId, titleOf, summaryOf])

  useEffect(() => {
    if (!context?.studioStorage || history.status !== 'ready' || !hydratedRef.current) return undefined
    if (history.conflict || composing || snapshotJson === lastSavedJsonRef.current) return undefined
    const timer = setTimeout(() => {
      void persistSnapshot(snapshotJson, snapshot, { kind: 'manual' })
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, composing, context?.studioStorage, persistSnapshot])

  const saveCurrentVersion = useCallback(async (): Promise<void> => {
    const saved = await historyRef.current.save(titleOf(snapshot), snapshot, summaryOf(snapshot), { kind: 'manual' })
    notify(actions, saved ? '已保存到当前空间的业务存储。' : '保存失败，当前内容仍保留，请稍后重试。', saved ? 'ok' : 'error')
  }, [actions, snapshot, titleOf, summaryOf])

  const restoreEntry = useCallback((entry: StudioHistoryEntry<T>): void => {
    if (typeof window !== 'undefined' && snapshotJson !== lastSavedJsonRef.current
      && !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')) {
      return
    }
    const next = normalize(entry.data)
    applyNormalized(next)
    onWork()
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }, [actions, applyNormalized, normalize, onWork, snapshotJson])

  const adoptEntry = useCallback(async (entry: StudioHistoryEntry<T>): Promise<void> => {
    const adopted = normalize(entry.data)
    applyNormalized(adopted)
    const ok = await historyRef.current.save(
      titleOf(adopted),
      adopted,
      `${summaryOf(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    onWork()
    notify(actions, ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。', ok ? 'ok' : 'error')
  }, [actions, applyNormalized, normalize, onWork, summaryOf, titleOf])

  const handleContinue = useCallback((entry: StudioHistoryEntry<T>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, `${pageLabel} · 历史原会话`)
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }, [actions, pageLabel])

  const handleReference = useCallback(async (entry: StudioHistoryEntry<T>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const old = normalize(entry.data)
    const text = referenceTextOf(old)
    if (!text) {
      notify(actions, '这条历史记录没有可引用的脚本内容。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, text)
    notify(
      actions,
      result === 'referenced'
        ? '已将结果放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制结果，请在官方输入框粘贴后由你发送。'
          : '未能引用该结果，可恢复版本后手动复制。',
      result === 'failed' ? 'error' : 'info',
    )
  }, [actions, normalize, referenceTextOf])

  const handleDeleteEntry = useCallback(async (id: string): Promise<void> => {
    const ok = await historyRef.current.remove(id)
    notify(actions, ok ? '已删除该历史记录；原会话和附件不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }, [actions])

  const handleClearHistory = useCallback(async (): Promise<void> => {
    if (typeof window !== 'undefined' && !window.confirm('清空本页的历史版本？当前草稿和原会话不会被删除。')) return
    const ok = await historyRef.current.clear()
    notify(actions, ok ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', ok ? 'info' : 'error')
  }, [actions])

  const persistCompletedVersion = useCallback(async (
    data: T,
    source: StudioHistoryEntry<T>['source'],
    summarySuffix?: string,
  ): Promise<boolean> => {
    const controller = historyRef.current
    const title = titleOf(data)
    const baseSummary = summaryOf(data)
    const summary = summarySuffix ? `${baseSummary} · ${summarySuffix}` : baseSummary
    const draftOk = await controller.saveDraft(draftId, title, data, summary, source)
    if (draftOk) lastSavedJsonRef.current = JSON.stringify(data)
    const saved = await controller.save(title, data, summary, source)
    return saved !== null
  }, [draftId, summaryOf, titleOf])

  return {
    history,
    saveCurrentVersion,
    restoreEntry,
    adoptEntry,
    handleContinue,
    handleReference,
    handleDeleteEntry,
    handleClearHistory,
    persistCompletedVersion,
  }
}

/* ------------------------------------------------------------------ */
/* Header / tabs / persona switch                                      */
/* ------------------------------------------------------------------ */

interface HeaderProps {
  readonly titleId: string
  readonly mode: ScriptMode
  readonly view: PageView
  readonly onViewChange: (next: PageView) => void
  readonly personaOn: boolean
  readonly onTogglePersona: () => void
  readonly onBack?: () => void
}

function ScriptPageHeader({
  titleId,
  mode,
  view,
  onViewChange,
  personaOn,
  onTogglePersona,
  onBack,
}: HeaderProps) {
  const isVideo = mode === 'video'
  return (
    <RestoredHeader
      titleId={titleId}
      title={isVideo ? '短视频创作' : '直播脚本'}
      onBack={onBack}
      leading={<ScriptViewTabs view={view} onViewChange={onViewChange} />}
      compact={
        <RestoredSelect
          variant="topbar"
          ariaLabel="页面视图"
          value={view}
          options={[
            { value: 'work', label: '创作' },
            { value: 'history', label: '历史' },
          ]}
          onChange={(value) => onViewChange(value as PageView)}
        />
      }
      actions={
        <RestoredTopbarBind
          className="slr-persona"
          active={personaOn}
          ariaPressed={personaOn}
          ariaLabel={personaOn ? '已选用人设，点击关闭' : '未选用人设，点击开启'}
          title="控制本次执行是否附带可用的人设引用或人设文本"
          onClick={onTogglePersona}
        >
          <Icon name="user" size={14} />
          <span>{personaOn ? '已附加人设' : '未附加人设'}</span>
          <span className="slr-switch" aria-hidden="true" />
        </RestoredTopbarBind>
      }
    />
  )
}

/* ------------------------------------------------------------------ */
/* Video workspace: sticky phone + storyboard + process panel          */
/* ------------------------------------------------------------------ */

interface VideoWorkspaceProps {
  readonly tab: 'script' | 'storyboard'
  readonly product: string
  readonly segments: readonly RestoredVideoSegment[]
  readonly editedIds: ReadonlySet<string>
  readonly rewriteAvailable: boolean
  readonly running: boolean
  readonly phonePreviewOpen: boolean
  readonly onTogglePhonePreview: () => void
  readonly onAdd: () => void
  readonly onRemove: (id: string) => void
  readonly onUpdate: (id: string, patch: Partial<RestoredVideoSegment>) => void
  readonly onCopy: (text: string) => void
  readonly onAlternate: (seg: RestoredVideoSegment) => void
}

/** Local preview selection and autoplay timers stay in the page entry. */
function useVideoWorkspaceState(segments: readonly RestoredVideoSegment[]) {
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(false)
  const previousLength = useRef(segments.length)

  useEffect(() => {
    if (segments.length > previousLength.current) {
      setActive(segments.length - 1)
    } else if (active > segments.length - 1) {
      setActive(Math.max(0, segments.length - 1))
    }
    previousLength.current = segments.length
  }, [segments.length, active])

  useEffect(() => {
    if (!playing || segments.length < 2) return undefined
    if (typeof window === 'undefined') return undefined
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
    if (reduce) return undefined
    const timer = window.setInterval(() => {
      setActive((prev) => {
        const next = prev + 1
        if (next >= segments.length) {
          setPlaying(false)
          return prev
        }
        return next
      })
    }, 2300)
    return () => window.clearInterval(timer)
  }, [playing, segments.length])

  useEffect(() => {
    if (segments.length < 2 && playing) setPlaying(false)
  }, [segments.length, playing])

  return { active, setActive, playing, setPlaying }
}

function VideoWorkspaceView({
  tab,
  product,
  segments,
  editedIds,
  rewriteAvailable,
  running,
  phonePreviewOpen,
  onTogglePhonePreview,
  onAdd,
  onRemove,
  onUpdate,
  onCopy,
  onAlternate,
}: VideoWorkspaceProps) {
  const { active, setActive, playing, setPlaying } = useVideoWorkspaceState(segments)
  const readView = (
    <VideoScriptRead
      product={product}
      segments={segments}
      active={active}
      editedIds={editedIds}
      rewriteAvailable={rewriteAvailable}
      running={running}
      onSelect={setActive}
      onUpdate={onUpdate}
      onAdd={onAdd}
      onCopy={onCopy}
      onAlternate={onAlternate}
      onRemove={onRemove}
    />
  )
  return (
    <div className={`slr-video-view${tab === 'script' && !phonePreviewOpen ? ' slr-video-view--script-only' : ''}`}>
      {tab === 'script' ? (
        <>
          <div className="slr-video-view__bar">
            <span className="slr-video-view__bar-label">当前口播稿</span>
            <button
              type="button"
              className="slr-btn slr-btn--sm"
              aria-expanded={phonePreviewOpen}
              title={phonePreviewOpen ? '收起竖屏手机预览，专注编辑口播稿' : '按当前分镜口播展开竖屏手机预览'}
              onClick={onTogglePhonePreview}
            >
              <Icon name="clapper" size={13} />
              {phonePreviewOpen ? '收起手机预览' : '手机预览'}
            </button>
          </div>
          {phonePreviewOpen ? (
            <div className="slr-vid">
              <VideoPhonePreview
                segments={segments}
                active={active}
                playing={playing}
                onSelectSegment={(index) => {
                  setPlaying(false)
                  setActive(index)
                }}
                onTogglePlay={() => {
                  if (segments.length < 2) return
                  if (!playing) setActive(0)
                  setPlaying((prev) => !prev)
                }}
              />

              <RestoredColumnDivider
                className="slr-vid-divider"
                label="调整视频预览与口播稿宽度"
                previewSelector=".slr-phone-wrap"
                widthVariable="--slr-preview-width"
                defaultWidth={264}
                minWidth={220}
                minMainWidth={360}
                maxPreviewRatio={0.42}
              />

              {readView}
            </div>
          ) : (
            readView
          )}
        </>
      ) : (
        <VideoStoryboard
          product={product}
          segments={segments}
          active={active}
          rewriteAvailable={rewriteAvailable}
          running={running}
          onSelect={setActive}
          onUpdate={onUpdate}
          onAdd={onAdd}
          onCopy={onCopy}
          onAlternate={onAlternate}
          onRemove={onRemove}
        />
      )}
    </div>
  )
}
/* ------------------------------------------------------------------ */
/* Live workspace: 3-column control room                               */
/* ------------------------------------------------------------------ */

interface LiveWorkspaceProps {
  readonly product: string
  readonly segments: readonly RestoredLiveSegment[]
  readonly editedIds: ReadonlySet<string>
  readonly rewriteAvailable: boolean
  readonly running: boolean
  readonly onAdd: () => void
  readonly onRemove: (id: string) => void
  readonly onUpdate: (id: string, patch: Partial<RestoredLiveSegment>) => void
  readonly onCopy: (text: string) => void
  readonly onAlternate: (seg: RestoredLiveSegment) => void
  readonly onOpenPrompter: () => void
}

/** Selection, checklist ticks, pagination and preview timers stay in the entry. */
function useLiveWorkspaceState(segments: readonly RestoredLiveSegment[]) {
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [checklistPage, setChecklistPage] = useState(0)
  const [timelinePage, setTimelinePage] = useState(0)
  const previousLength = useRef(segments.length)

  useEffect(() => {
    if (segments.length > previousLength.current) {
      setActive(segments.length - 1)
    } else if (active > segments.length - 1) {
      setActive(Math.max(0, segments.length - 1))
    }
    previousLength.current = segments.length
  }, [segments.length, active])

  useEffect(() => {
    if (!playing || !segments.length || segments.length < 2) return undefined
    if (typeof window === 'undefined') return undefined
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
    if (reduce) return undefined
    const timer = window.setTimeout(() => {
      setActive((prev) => {
        const next = prev + 1
        if (next >= segments.length) {
          setPlaying(false)
          return prev
        }
        return next
      })
    }, 3200)
    return () => window.clearTimeout(timer)
  }, [playing, active, segments.length])

  useEffect(() => {
    if (segments.length < 2 && playing) setPlaying(false)
  }, [segments.length, playing])

  useEffect(() => {
    setTimelinePage(timelinePageOfActive(active))
  }, [active])

  return {
    active, setActive, playing, setPlaying, checked, setChecked,
    checklistPage, setChecklistPage, timelinePage, setTimelinePage,
  }
}

function LiveWorkspaceView({
  product,
  segments,
  editedIds,
  rewriteAvailable,
  running,
  onAdd,
  onRemove,
  onUpdate,
  onCopy,
  onAlternate,
  onOpenPrompter,
}: LiveWorkspaceProps) {
  const {
    active, setActive, playing, setPlaying, checked, setChecked,
    checklistPage, setChecklistPage, timelinePage, setTimelinePage,
  } = useLiveWorkspaceState(segments)

  const checklist = useMemo(() => buildLiveChecklist(segments), [segments])
  const done = liveChecklistDone(checklist, checked)
  const checklistPager = paginateLiveChecklist(checklist, checklistPage)
  const checklistPageCount = checklistPager.pageCount
  const safeChecklistPage = checklistPager.page
  const checklistSlice = checklistPager.items
  const timelinePager = paginateLiveTimeline(segments, timelinePage)
  const timelinePageCount = timelinePager.pageCount
  const safeTimelinePage = timelinePager.page
  const timelineSlice = timelinePager.items

  return (
    <div className="slr-liv">
      <LiveTimelinePanel
        product={product}
        segments={segments}
        active={active}
        timelinePage={safeTimelinePage}
        timelinePageCount={timelinePageCount}
        timelineItems={timelineSlice}
        onAdd={onAdd}
        onSelect={setActive}
        onPageChange={setTimelinePage}
      />

      <LivePrompterPanel
        segments={segments}
        active={active}
        playing={playing}
        editedIds={editedIds}
        rewriteAvailable={rewriteAvailable}
        running={running}
        onPrevChapter={() => setActive((value) => Math.max(0, value - 1))}
        onNextChapter={() => setActive((value) => Math.min(segments.length - 1, value + 1))}
        onTogglePlay={() => {
          if (segments.length < 2) return
          if (!playing) setActive(0)
          setPlaying((prev) => !prev)
        }}
        onOpenPrompter={onOpenPrompter}
        onCopy={onCopy}
        onRemove={onRemove}
        onUpdate={onUpdate}
        onAlternate={onAlternate}
        onAdd={onAdd}
      />

      <LiveChecklistPanel
        checklist={checklist}
        done={done}
        page={safeChecklistPage}
        pageCount={checklistPageCount}
        items={checklistSlice}
        checked={checked}
        onCheckedChange={(key, value) => setChecked((prev) => ({ ...prev, [key]: value }))}
        onPageChange={setChecklistPage}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Shared page behaviors                                               */
/* ------------------------------------------------------------------ */

function useScriptNotice(actions: StudioPageProps['actions']) {
  const [notice, setNotice] = useState<{ tone: NoticeTone; text: string } | null>(null)
  function announce(text: string, tone: NoticeTone = 'info') {
    setNotice({ tone, text })
    notify(actions, text, tone)
  }
  return { notice, announce, clearNotice: () => setNotice(null) }
}

async function copyToClipboard(text: string, announce: (text: string, tone?: NoticeTone) => void) {
  const value = text.trim()
  if (!value) {
    announce('没有可复制的内容。', 'warning')
    return
  }
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value)
      announce('已复制到剪贴板。', 'ok')
    } else {
      announce('当前环境不支持自动复制，请手动选择文本复制。', 'warning')
    }
  } catch {
    announce('复制失败，请手动选择文本复制。', 'error')
  }
}

function spokenScriptText(segments: readonly RestoredVideoSegment[]): string {
  return segments
    .map((segment) => segment.spoken.trim())
    .filter(Boolean)
    .join('\n\n')
}

function downloadTextFile(filename: string, content: string): boolean {
  if (
    typeof document === 'undefined'
    || typeof Blob === 'undefined'
    || typeof URL === 'undefined'
    || typeof URL.createObjectURL !== 'function'
  ) return false
  try {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1500)
    return true
  } catch {
    return false
  }
}

/* ------------------------------------------------------------------ */
/* Exported page: 视频脚本                                             */
/* ------------------------------------------------------------------ */

export function RestoredVideoScriptStudio(props: RestoredVideoScriptStudioProps) {
  const { context, actions, initialSegments, injectStyle = true } = props
  useRestoredStyle('video-script', injectStyle ? RESTORED_PAGE_CSS : '')
  const titleId = useId()
  const [view, setView] = useState<PageView>('work')
  useStudioDeliveryHistoryFocus('video-script', () => setView('history'))
  const [config, setConfig] = useState<ScriptDraftConfig>(() => createInitialConfig('video', context))
  const [segments, setSegments] = useState<RestoredVideoSegment[]>(() =>
    (initialSegments ?? []).map((segment) => ({ ...segment })),
  )
  const [editedIds, setEditedIds] = useState<Set<string>>(() => new Set())
  const [personaOn, setPersonaOn] = useState(false)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [breakdownOpen, setBreakdownOpen] = useState(false)
  const [material, setMaterial] = useState('')
  const [breakdown, setBreakdown] = useState<RestoredVideoSegment[]>([])
  const [purposeAuto, setPurposeAuto] = useState(true)
  const [breakdownRunning, setBreakdownRunning] = useState(false)
  const [showResult, setShowResult] = useState(() => (initialSegments?.length ?? 0) > 0)
  const [phonePreviewOpen, setPhonePreviewOpen] = useState(() => (initialSegments?.length ?? 0) > 0)
  const [resultOrigin, setResultOrigin] = useState<'manual' | 'ai'>('manual')
  const [prompterOpen, setPrompterOpen] = useState(false)
  const [composing, setComposing] = useState(false)
  const [viewMode, setViewMode] = useState<'original' | 'reference'>('original')
  const [outputTab, setOutputTab] = useState<ScriptOutputTab>('script')
  const [runState, setRunState] = useState<ScriptRunState>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const abortRef = useRef<AbortController | null>(null)
  const { notice, announce } = useScriptNotice(actions)
  useEffect(() => {
    if (viewMode === 'reference') {
      setOutputTab('breakdown')
    } else {
      setOutputTab((tab) => (tab === 'breakdown' ? 'script' : tab))
    }
  }, [viewMode])
  const handoffAvailable = typeof actions?.bringToConversation === 'function'
  const execution = context?.execution
  const executionStatus = execution?.status()
  const executionReady = executionStatus?.state === 'ready'
  const executionReason = executionStatus?.reason
  const prefill = context?.prefill
  const productRef = pickScriptRef(context?.products, prefill?.productRefId) ?? pickScriptRef(context?.products, context?.defaultProductId)
  const personaRef = pickScriptRef(context?.personas, prefill?.personaRefId) ?? pickScriptRef(context?.personas, context?.defaultPersonaId)
  const editedIdList = useMemo(() => Array.from(editedIds), [editedIds])
  const snapshot = useMemo<VideoScriptDraft>(() => ({
    config, segments, editedIds: editedIdList, personaOn, resultOrigin, showResult, material, breakdown, purposeAuto,
  }), [config, segments, editedIdList, personaOn, resultOrigin, showResult, material, breakdown, purposeAuto])
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const latestSnapshotRef = useRef(snapshot)
  latestSnapshotRef.current = snapshot
  const onWork = useCallback(() => setView('work'), [])
  const applyNormalized = useCallback((next: VideoScriptDraft) => {
    setConfig(next.config)
    setSegments(next.segments.map((segment) => ({ ...segment })))
    setEditedIds(new Set(next.editedIds))
    setPersonaOn(next.personaOn)
    setResultOrigin(next.resultOrigin)
    setShowResult(next.showResult)
    setMaterial(next.material)
    setBreakdown(next.breakdown.map((segment) => ({ ...segment })))
    setPurposeAuto(next.purposeAuto)
  }, [])
  const store = useScriptPersistence<VideoScriptDraft>({
    context, actions, pageId: 'video-script', pageLabel: '视频脚本', draftId: 'video-script:current',
    snapshot, snapshotJson, composing,
    normalize: normalizeVideoDraft,
    applyNormalized,
    titleOf: videoDraftTitle,
    summaryOf: videoDraftSummary,
    referenceTextOf: videoReferenceText,
    onWork,
  })
  const { history } = store

  function updateConfig(patch: Partial<ScriptDraftConfig>) {
    setConfig((prev) => ({ ...prev, ...patch }))
  }

  function updateSegment(id: string, patch: Partial<RestoredVideoSegment>) {
    setSegments((prev) => prev.map((seg) => (seg.id === id ? { ...seg, ...patch } : seg)))
    setEditedIds((prev) => {
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }

  function addSegment() {
    setShowResult(true)
    setSegments((prev) => [
      ...prev,
      {
        id: nextLocalId('v', prev),
        name: `新分镜 ${prev.length + 1}`,
        purpose: '',
        spoken: '',
        visual: '',
      },
    ])
  }

  function removeSegment(id: string) {
    setSegments((prev) => prev.filter((seg) => seg.id !== id))
    setEditedIds((prev) => {
      if (!prev.has(id)) return prev
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }

  function resetAll() {
    if (runState === 'running') {
      announce('正在执行中，请先取消本次执行再重置。', 'warning')
      return
    }
    setConfig(createInitialConfig('video', undefined))
    setSegments([])
    setEditedIds(new Set())
    setMaterial('')
    setBreakdown([])
    setPurposeAuto(true)
    setAdvancedOpen(false)
    setBreakdownOpen(false)
    setPrompterOpen(false)
    setPhonePreviewOpen(false)
    setPersonaOn(false)
    setViewMode('original')
    setOutputTab('script')
    setView('work')
    setShowResult(false)
    setResultOrigin('manual')
    setRunState('idle')
    setRunMessage('')
    setHandoffState('idle')
    announce('已重置为空白草稿。', 'info')
  }

  function buildVideoInput(taskMode: 'generate' | 'rewrite', target?: RestoredVideoSegment, breakdownMode = false) {
    const lengthMode = videoLengthModeOf(config.durationSec)
    const effectiveGoal = breakdownMode ? '参考拆解' : purposeAuto ? '自动判断' : config.goal
    const effectiveStructureId = breakdownMode ? 'breakdown' : purposeAuto ? 'auto' : config.structureId
    const topicText = config.product.trim()
      || material.trim().split('\n').find((line) => line.trim())?.trim().slice(0, 200)
      || config.refCompetitor.trim().slice(0, 200)
    const materialIntro = [config.intro.trim(), material.trim()].filter(Boolean).join('\n\n')
    const params: Record<string, string> = {
      structureNames: breakdownMode
        ? '参考稿拆解（开头 → 转折 → 结尾）'
        : purposeAuto
          ? '由技能根据素材自动判断叙事结构'
          : resolveStructures('video', config.goal).find(item => item.id === config.structureId)?.segments.map(s => s.name).join(' → ') ?? '',
      durationSec: String(config.durationSec),
      durationLabel: breakdownMode ? '拆解参考稿' : lengthMode === 'auto' ? '按素材决定' : durationLabelOf('video', config.durationSec),
      goal: effectiveGoal,
      platform: config.platform,
      structureId: effectiveStructureId,
      customStructure: config.customStructure.trim(),
      intro: materialIntro.slice(0, 6000),
      audience: config.audience.trim(),
      sellingPoints: config.sellingPoints.trim(),
      pain: config.pain.trim(),
      strength: String(config.strength),
      strengthLabel: strengthText(config.strength),
      mustWords: config.mustWords.trim(),
      bannedWords: config.bannedWords.trim(),
      refGood: config.refGood.trim(),
      refCompetitor: config.refCompetitor.trim(),
      offer: config.offer.trim(),
      interactionNodes: String(config.interactionNodes),
      personaOn: String(personaOn),
      currentSegments: segments
        .map((seg, index) => `${index + 1}. ${seg.name.trim() || '未命名分镜'}：${seg.spoken.trim()}`)
        .join('\n')
        .slice(0, 6000),
      ...(target ? {
        targetName: target.name,
        targetPurpose: target.purpose,
        targetVisual: target.visual,
      } : {}),
    }
    const productText = scriptRefDisplay(productRef) || (prefill?.productText ?? '').trim() || config.product.trim()
    const personaText = personaOn ? (scriptRefDisplay(personaRef) || (prefill?.personaText ?? '').trim()) : ''
    const form = {
      topic: topicText,
      productRefId: productRef?.id ?? '',
      productText,
      personaRefId: personaOn ? (personaRef?.id ?? '') : '',
      personaText,
      goal: effectiveGoal,
      platform: config.platform,
      params,
    }
    const base: StudioExecutionInput & {actionId: string} = {
      pageId: 'video-script',
      actionId: `video-script:${taskMode}`,
      methodId: 'video-script',
      mode: taskMode,
      form,
      product: productRef,
      persona: personaOn ? personaRef : null,
      goal: effectiveGoal,
      goalLabel: effectiveGoal,
      platform: config.platform,
      params,
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
    }
    if (taskMode === 'rewrite' && target) {
      return { ...base, targetItemId: target.id, targetText: target.spoken.trim() }
    }
    return base
  }

  async function runVideoTask(taskMode: 'generate' | 'rewrite', target?: RestoredVideoSegment) {
    const adapter = context?.execution
    if (!adapter) {
      announce('当前宿主未提供 AI 执行入口，未执行生成；可继续手动编辑当前草稿。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    if (taskMode === 'generate' && !config.product.trim() && !material.trim()) {
      announce('先在左侧写下这条视频想讲什么（观点、案例、想讲给谁听）。', 'warning')
      return
    }
    if (taskMode === 'generate' && viewMode === 'reference' && !config.refCompetitor.trim()) {
      announce('请先在左侧粘贴参考口播全文，再生成自己的口播稿。', 'warning')
      return
    }
    if (taskMode === 'generate' && viewMode === 'reference' && breakdown.length === 0) {
      announce('请先点「拆解参考稿」，看清结构与素材对照后再用自己的素材写稿。', 'warning')
      return
    }
    if (taskMode === 'rewrite' && (!target?.spoken.trim() || !segments.some((seg) => seg.id === target.id))) {
      announce('请先选中已有口播的分镜。', 'warning')
      return
    }
    const fresh = adapter.status()
    if (fresh.state !== 'ready') {
      const reason = fresh.reason || '当前空间尚未配置可用模型。'
      setRunState('error')
      setRunMessage(`AI 执行未就绪：${reason}`)
      announce(reason, 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    setHandoffState('idle')
    setRunState('running')
    const targetIndex = target ? segments.findIndex((seg) => seg.id === target.id) : -1
    setRunMessage(taskMode === 'rewrite' && target
      ? `正在改写第 ${targetIndex + 1} 段口播…`
      : '正在调用官方 AI 生成视频脚本…')
    const input = buildVideoInput(taskMode, target)
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有脚本保留。')
        notify(actions, '已取消本次执行，输入与现有脚本保留。', 'info')
        return
      }
      const status = outcome.status
      if (status === 'failed' || status === 'rejected') {
        const reason = outcome.error || outcome.message || '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${reason}。现有脚本未改变。`)
        notify(actions, `执行失败：${reason}`, 'error')
        return
      }
      if (status === 'cancelled') {
        const message = outcome.error || '已取消本次执行，输入与现有脚本保留。'
        setRunState('cancelled')
        setRunMessage(message)
        notify(actions, message, 'info')
        return
      }
      if (status !== 'completed') {
        const message = outcome.message || outcome.error || '任务尚未完成，等待官方会话返回。'
        setRunState('pending')
        setRunMessage(`任务尚未完成（${pendingStatusLabel(status)}）：${message} 现有脚本未改变。`)
        notify(actions, message, 'info')
        return
      }
      const latestBase = latestSnapshotRef.current
      if (JSON.stringify(latestBase) !== snapshotJson) throw Error('生成期间草稿有变更，请在官方会话查看候选')
      const items = scriptItems(outcome)
      const source = aiSourceFromOutcome(outcome)
      if (taskMode === 'rewrite' && target) {
        const liveTarget = latestBase.segments.find((seg) => seg.id === target.id)
        if (!liveTarget) {
          setRunState('error')
          setRunMessage('目标分镜已不存在，结果未回填；现有脚本未改变。')
          notify(actions, '目标分镜已不存在，结果未回填。', 'error')
          return
        }
        const replacement = items[0]
        if (!window.confirm(`仅替换选中分镜的口播？\n\n${replacement}`)) {
          setRunState('done')
          setRunMessage('未采用改写，原稿已保留。可在官方会话查看候选。')
          return
        }
        const nextSegments = latestBase.segments.map((seg) =>
          seg.id === target.id ? { ...seg, spoken: replacement.slice(0, 20000) } : seg,
        )
        const nextDraft = normalizeVideoDraft({
          ...latestBase,
          segments: nextSegments,
          editedIds: latestBase.editedIds.filter((id) => id !== target.id),
          resultOrigin: 'ai',
          showResult: true,
        })
        applyNormalized(nextDraft)
        const saved = await store.persistCompletedVersion(nextDraft, source, '局部改写')
        const currentIndex = latestBase.segments.findIndex((seg) => seg.id === target.id)
        const note = `已改写第 ${currentIndex + 1} 段口播，其余分镜保持原样。`
        const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
        setRunState(saved ? 'done' : 'error')
        setRunMessage(`${note}${savedNote}`)
        notify(actions, `${note}${savedNote}`, saved ? 'ok' : 'error')
        return
      }
      const stamp = Date.now()
      const generated = items.map((text, index) => ({ ...JSON.parse(text), id: `ai-v-${stamp}-${index}` }))
      if (segments.length && !window.confirm(`采用 ${generated.length} 段新分镜，替换当前脚本？\n${generated.map(s => s.name).join(' → ')}`)) {
        setRunState('done')
        setRunMessage('未采用新分镜，原稿已保留。可在官方会话查看候选。')
        return
      }
      const nextDraft = normalizeVideoDraft({
        ...latestBase,
        segments: generated,
        editedIds: [],
        resultOrigin: 'ai',
        showResult: true,
      })
      applyNormalized(nextDraft)
      const saved = await store.persistCompletedVersion(nextDraft, source, '官方 AI 生成')
      const countNote = `已回填 ${nextDraft.segments.length} 段分镜。`
      const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'done' : 'error')
      setRunMessage(`${countNote}${savedNote}`)
      notify(actions, `${countNote}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有脚本保留。')
        notify(actions, '已取消本次执行，输入与现有脚本保留。', 'info')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有脚本未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  async function runVideoBreakdown() {
    const adapter = context?.execution
    if (!adapter) {
      announce('当前宿主未提供 AI 执行入口，未执行拆解；可继续手动填写素材对照。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    if (!config.refCompetitor.trim()) {
      announce('请先在左侧粘贴参考口播全文。', 'warning')
      return
    }
    const fresh = adapter.status()
    if (fresh.state !== 'ready') {
      const reason = fresh.reason || '当前空间尚未配置可用模型。'
      setRunState('error')
      setRunMessage(`AI 执行未就绪：${reason}`)
      announce(reason, 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    setHandoffState('idle')
    setBreakdownRunning(true)
    setRunState('running')
    setRunMessage('正在拆解参考稿的结构…')
    setOutputTab('breakdown')
    const input = buildVideoInput('generate', undefined, true)
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次拆解，参考稿与现有脚本保留。')
        notify(actions, '已取消本次拆解，参考稿与现有脚本保留。', 'info')
        return
      }
      const status = outcome.status
      if (status === 'failed' || status === 'rejected') {
        const reason = outcome.error || outcome.message || '执行失败'
        setRunState('error')
        setRunMessage(`拆解失败：${reason}。现有脚本未改变。`)
        notify(actions, `拆解失败：${reason}`, 'error')
        return
      }
      if (status !== 'completed') {
        const message = outcome.message || outcome.error || '任务尚未完成，等待官方会话返回。'
        setRunState('pending')
        setRunMessage(`拆解尚未完成（${pendingStatusLabel(status)}）：${message} 现有脚本未改变。`)
        notify(actions, message, 'info')
        return
      }
      const latestBase = latestSnapshotRef.current
      if (JSON.stringify(latestBase) !== snapshotJson) throw Error('拆解期间草稿有变更，请在官方会话查看候选')
      const items = scriptItems(outcome)
      const source = aiSourceFromOutcome(outcome)
      const stamp = Date.now()
      const rows = normalizeVideoSegments(items.map((text) => ({ ...JSON.parse(text), id: `ai-bd-${stamp}` })))
      if (!rows.length) throw Error('拆解结果为空')
      if (latestBase.breakdown.length && !window.confirm(`替换已有 ${latestBase.breakdown.length} 段拆解？\n${rows.map((row) => row.name).join(' → ')}`)) {
        setRunState('done')
        setRunMessage('未采用新拆解，原拆解已保留。可在官方会话查看候选。')
        return
      }
      const nextDraft = normalizeVideoDraft({ ...latestBase, breakdown: rows })
      applyNormalized(nextDraft)
      const saved = await store.persistCompletedVersion(nextDraft, source, '参考稿拆解')
      const note = `已拆解参考稿 ${nextDraft.breakdown.length} 段；请对照右侧拆解与素材，再用自己的素材写稿。`
      const savedNote = saved ? '拆解结果已保存到业务历史。' : '拆解已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'done' : 'error')
      setRunMessage(`${note}${savedNote}`)
      notify(actions, `${note}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次拆解，输入与现有脚本保留。')
        notify(actions, '已取消本次拆解，输入与现有脚本保留。', 'info')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`拆解失败：${message}。现有脚本未改变。`)
        notify(actions, `拆解失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setBreakdownRunning(false)
    }
  }

  async function handleHandoff() {
    if (!actions?.bringToConversation || handoffState === 'sending' || runState === 'running') return
    if (!config.product.trim() && !material.trim() && segments.length === 0) {
      announce('请先填写产品或主题、素材，或手动添加分镜。', 'warning')
      return
    }
    setHandoffState('sending')
    const product = config.product.trim()
    const ok = await handoffDraft(actions, {
      pageId: 'video-script',
      methodId: 'video-script',
      title: `视频脚本：${product || '未命名主题'}`,
      draftText: buildVideoDraftText(config, segments, material, breakdown),
      context,
      items: segments.map((seg) => ({ id: seg.id, text: seg.spoken.trim() || seg.name.trim() })),
      selectedItemIds: segments.map((seg) => seg.id),
      mode: 'generate',
    })
    setHandoffState(ok ? 'done' : 'error')
    announce(
      ok ? '已仅把草稿带到 AI 对话（未自动发送，请在对话中确认）。' : '未能带入 AI 对话，当前草稿已保留。',
      ok ? 'ok' : 'error',
    )
  }

  const prompterItems: PrompterItem[] = segments.map((seg) => ({
    id: seg.id,
    name: seg.name,
    spoken: seg.spoken,
    aside: '',
    purpose: '',
  }))
  const prefillProduct = (prefill?.topic ?? '').trim() || (prefill?.productText ?? '').trim()
  const prefillPersona = (prefill?.personaText ?? '').trim()
  const contextRefs = {
    productRef: scriptRefDisplay(productRef),
    personaRef: scriptRefDisplay(personaRef),
    ...(prefillProduct ? { prefillProduct } : {}),
    ...(prefillPersona ? { prefillPersona } : {}),
  }
  function togglePersona() {
    const next = !personaOn
    setPersonaOn(next)
    announce(next ? '已打开人设附加：本次执行会附带可用的人设引用或人设文本。' : '已关闭人设附加：本次执行不会附带人设。', 'info')
  }
  function handleCopySpoken() {
    void copyToClipboard(spokenScriptText(segments), announce)
  }
  function handleDownload() {
    const body = buildVideoCopyText(segments)
    if (!body.trim()) {
      announce('还没有可下载的口播稿，请先填写或生成口播稿。', 'warning')
      return
    }
    const productName = config.product.trim()
    const safeName = (productName || '原创口播稿').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 48)
    const ok = downloadTextFile(productName ? `${safeName}-口播稿与分镜.md` : `${safeName}-口播稿与分镜.md`, `${body}\n`)
    announce(
      ok ? '已开始下载口播稿与拍摄分镜。' : '当前环境不支持本地下载，请使用「复制全文」保存口播稿与分镜。',
      ok ? 'ok' : 'warning',
    )
  }
  const productLabel = config.product.trim() || '未填写主题'
  const canHandoff = handoffAvailable && Boolean(config.product.trim() || material.trim() || segments.length > 0)
  const running = runState === 'running'
  const videoPrimaryLabel = breakdownRunning
    ? '正在拆解参考稿…'
    : running
      ? '正在生成视频脚本…'
      : executionReady
        ? viewMode === 'reference' ? '用我的素材写稿' : '生成视频脚本'
        : 'AI 执行未就绪'
  const videoReferenceRequired = viewMode === 'reference' && !config.refCompetitor.trim()
  const videoBreakdownRequired = viewMode === 'reference' && breakdown.length === 0
  const videoPrimaryDisabled = !executionReady || (!config.product.trim() && !material.trim()) || running || videoReferenceRequired || videoBreakdownRequired
  const outputTabs: readonly OutputTabOption[] =
    viewMode === 'reference'
      ? [
          { id: 'breakdown', label: '参考稿拆解' },
          { id: 'script', label: '口播稿' },
          { id: 'storyboard', label: '分镜表' },
        ]
      : [
          { id: 'script', label: '口播稿' },
          { id: 'storyboard', label: '分镜表' },
        ]
  const activeOutputTab = outputTabs.some((tab) => tab.id === outputTab)
    ? outputTab
    : (viewMode === 'reference' ? 'breakdown' : 'script')
  const resultHint = segments.length
    ? resultOrigin === 'ai'
      ? '以下脚本由官方会话返回并回填，可继续手动编辑；未回传的时间码、评审与指标不展示。'
      : '以下内容由你在本页手动编辑；填写主题后可直接生成，结果会回填到这里。'
    : viewMode === 'reference'
      ? '拆解参考稿的结构后，用你自己的主题与素材生成口播稿；参考稿里的事实、身份与措辞不会写进成稿。'
      : '在左侧写下主题与素材，生成后口播稿会回填到这里；也可以直接在分镜表里手动添加和编辑。'

  return (
    <RestoredRoot pageId="video-script" className="slr-root slr-root--video" labelledBy={titleId}>
      <ScriptPageHeader
        titleId={titleId}
        mode="video"
        view={view}
        onViewChange={setView}
        personaOn={personaOn}
        onTogglePersona={togglePersona}
        onBack={actions?.onBack}
      />
      <RestoredBody defaultWidth={1240} minWidth={720}>
        <div className="slr-page" data-redesign-page="video-script">
          <NoticeBar notice={notice} />
          <RunNotice runState={runState} message={runMessage} />
          {view === 'history' ? (
            <div role="tabpanel" aria-label="视频脚本历史">
              <StudioHistoryView
                pageLabel="视频脚本"
                entries={history.entries}
                status={history.status}
                error={history.error}
                saving={history.saving}
                conflict={history.conflict}
                onSaveCurrent={() => void store.saveCurrentVersion()}
                onRetry={() => void history.reload()}
                onRestore={store.restoreEntry}
                onAdopt={(entry) => void store.adoptEntry(entry)}
                onContinue={store.handleContinue}
                onReference={(entry) => void store.handleReference(entry)}
                onDelete={(id) => void store.handleDeleteEntry(id)}
                onClear={() => void store.handleClearHistory()}
              />
            </div>
          ) : (
            <div
              className="slr-stack"
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={() => setComposing(false)}
            >
              {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
                <StudioToastStack
                  items={[{
                    id: 'video-draft-error',
                    tone: 'error',
                    text: `草稿保存状态：${history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}`,
                  }]}
                />
              ) : null}

              <div className="slr-modebar">
                <div className="slr-modes" role="tablist" aria-label="创作模式">
                  <button
                    type="button"
                    role="tab"
                    className={viewMode === 'original' ? 'is-active' : ''}
                    aria-selected={viewMode === 'original'}
                    onClick={() => setViewMode('original')}
                  >
                    <Icon name="sparkles" size={13} />
                    原创口播
                  </button>
                  <button
                    type="button"
                    role="tab"
                    className={viewMode === 'reference' ? 'is-active' : ''}
                    aria-selected={viewMode === 'reference'}
                    onClick={() => setViewMode('reference')}
                  >
                    <Icon name="refresh" size={13} />
                    爆款复刻
                  </button>
                </div>
                <p className="slr-modebar__hint">
                  {viewMode === 'reference'
                    ? '先贴参考稿做结构拆解，再用自己的素材生成口播稿；只学表达机制，不照抄原句。'
                    : '写下主题与素材，右侧生成口播稿并维护分镜；结果只来自官方会话回填或你手动编辑。'}
                </p>
              </div>

              <div className="slr-workbench">
                <div className="slr-col slr-col--input" aria-label="创作输入">
                  <ScriptInputForm
                    mode="video"
                    config={config}
                    onConfigChange={updateConfig}
                    advancedOpen={advancedOpen}
                    onToggleAdvanced={() => setAdvancedOpen((value) => !value)}
                    breakdownOpen={breakdownOpen}
                    onToggleBreakdown={() => setBreakdownOpen((value) => !value)}
                    executionReady={executionReady}
                    executionReason={executionReason}
                    running={running}
                    handoffAvailable={handoffAvailable}
                    canHandoff={canHandoff}
                    handoffSending={handoffState === 'sending'}
                    onGenerate={() => void runVideoTask('generate')}
                    onCancel={() => abortRef.current?.abort()}
                    onHandoff={() => void handleHandoff()}
                    onReset={resetAll}
                    hideActions
                    referenceMode={viewMode === 'reference'}
                    settingsOpen={(initialSegments?.length ?? 0) > 0}
                    contextRefs={contextRefs}
                    personaOn={personaOn}
                    onTogglePersona={togglePersona}
                    material={material}
                    onMaterialChange={setMaterial}
                    purposeAuto={purposeAuto}
                    onPurposeAutoChange={setPurposeAuto}
                    onBreakdown={() => void runVideoBreakdown()}
                    breakdownRunning={breakdownRunning}
                    breakdownReady={breakdown.length > 0}
                  />
                </div>

                <div className="slr-col slr-col--output" aria-label="口播稿与分镜表">
                  <div className="slr-output">
                    <VideoResultHeader
                      productLabel={productLabel}
                      config={{ ...config, goal: purposeAuto ? '自动判断' : config.goal }}
                      resultOrigin={resultOrigin}
                      segmentsCount={segments.length}
                      hasSpoken={segments.some((segment) => segment.spoken.trim().length > 0)}
                      outputTabs={outputTabs}
                      activeOutputTab={activeOutputTab}
                      resultHint={resultHint}
                      onSelectTab={setOutputTab}
                      onAddSegment={addSegment}
                      onOpenPrompter={() => setPrompterOpen(true)}
                      onCopyAll={() => void copyToClipboard(buildVideoCopyText(segments), announce)}
                      onCopySpoken={handleCopySpoken}
                      onDownload={handleDownload}
                    />

                    {activeOutputTab === 'breakdown' ? (
                      <VideoBreakdownView config={config} breakdown={breakdown} material={material} />
                    ) : (
                      <section className="slr-result" aria-label="视频脚本结果区">
                        <VideoWorkspaceView
                          tab={activeOutputTab === 'storyboard' ? 'storyboard' : 'script'}
                          product={config.product}
                          segments={segments}
                          editedIds={editedIds}
                          rewriteAvailable={executionReady}
                          running={running}
                          phonePreviewOpen={phonePreviewOpen}
                          onTogglePhonePreview={() => setPhonePreviewOpen((value) => !value)}
                          onAdd={addSegment}
                          onRemove={removeSegment}
                          onUpdate={updateSegment}
                          onCopy={(text) => void copyToClipboard(text, announce)}
                          onAlternate={(seg) => void runVideoTask('rewrite', seg)}
                        />
                      </section>
                    )}

                    <StudioActionBar className="slr-actions">
                      {running ? (
                        <button
                          type="button"
                          className="slr-btn"
                          onClick={() => abortRef.current?.abort()}
                        >
                          取消执行
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="slr-btn"
                        data-script-handoff=""
                        disabled={!canHandoff || handoffState === 'sending' || running}
                        title={
                          !handoffAvailable
                            ? '当前宿主未提供 AI 对话交接入口'
                            : !canHandoff
                              ? '先填写产品或主题，或手动添加内容'
                              : '仅把当前草稿带到官方 AI 对话（不会自动发送）'
                        }
                        onClick={() => void handleHandoff()}
                      >
                        <Icon name="copy" size={13} />
                        {handoffState === 'sending' ? '正在带入 AI 对话…' : '仅带到 AI 对话'}
                      </button>
                      <button
                        type="button"
                        className="slr-btn slr-btn--primary"
                        data-studio-primary=""
                        data-script-primary=""
                        disabled={videoPrimaryDisabled}
                        title={
                          !executionReady
                            ? (executionReason || '当前宿主未提供可用的 AI 执行入口')
                            : !config.product.trim() && !material.trim()
                              ? '先在左侧写下这条视频想讲什么，或填写产品/主题'
                              : videoReferenceRequired
                                ? '参考创作请先在左侧粘贴参考口播全文'
                                : videoBreakdownRequired
                                  ? '请先在左侧点「拆解参考稿」，对照拆解后再用自己的素材写稿'
                                  : '调用官方 AI 执行生成脚本并回填本页'
                        }
                        onClick={() => void runVideoTask('generate')}
                      >
                        <Icon name="sparkles" size={13} />
                        {videoPrimaryLabel}
                      </button>
                    </StudioActionBar>
                  </div>

                  {(segments.length > 0 || showResult) ? (
                    <ProcessPanel mode="video" phase={runState} originAi={resultOrigin === 'ai'} />
                  ) : null}
                </div>
              </div>
            </div>
          )}

          {prompterOpen && segments.length ? (
            <TeleprompterOverlay
              mode="video"
              product={config.product}
              items={prompterItems}
              onClose={() => setPrompterOpen(false)}
            />
          ) : null}
        </div>
      </RestoredBody>
    </RestoredRoot>
  )
}

/* ------------------------------------------------------------------ */
/* Exported page: 直播脚本                                             */
/* ------------------------------------------------------------------ */

export function RestoredLiveScriptStudio(props: RestoredLiveScriptStudioProps) {
  const { context, actions, initialSegments, initialProducts, injectStyle = true } = props
  useRestoredStyle('live-script', injectStyle ? RESTORED_PAGE_CSS : '')
  const titleId = useId()
  const [view, setView] = useState<PageView>('work')
  useStudioDeliveryHistoryFocus('live-script', () => setView('history'))
  const [config, setConfig] = useState<ScriptDraftConfig>(() => createInitialConfig('live', context))
  const [segments, setSegments] = useState<RestoredLiveSegment[]>(() =>
    (initialSegments ?? []).map((segment) => ({ ...segment })),
  )
  const [products, setProducts] = useState<RestoredLiveProduct[]>(() =>
    (initialProducts ?? []).map((product) => ({ ...product })),
  )
  const [editedIds, setEditedIds] = useState<Set<string>>(() => new Set())
  const [personaOn, setPersonaOn] = useState(false)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [breakdownOpen, setBreakdownOpen] = useState(false)
  const [showResult, setShowResult] = useState(() => (initialSegments?.length ?? 0) > 0)
  const [resultOrigin, setResultOrigin] = useState<'manual' | 'ai'>('manual')
  const [prompterOpen, setPrompterOpen] = useState(false)
  const [composing, setComposing] = useState(false)
  const [runState, setRunState] = useState<ScriptRunState>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const abortRef = useRef<AbortController | null>(null)
  const { notice, announce } = useScriptNotice(actions)
  const handoffAvailable = typeof actions?.bringToConversation === 'function'
  const execution = context?.execution
  const executionStatus = execution?.status()
  const executionReady = executionStatus?.state === 'ready'
  const executionReason = executionStatus?.reason
  const prefill = context?.prefill
  const productRef = pickScriptRef(context?.products, prefill?.productRefId) ?? pickScriptRef(context?.products, context?.defaultProductId)
  const personaRef = pickScriptRef(context?.personas, prefill?.personaRefId) ?? pickScriptRef(context?.personas, context?.defaultPersonaId)
  const editedIdList = useMemo(() => Array.from(editedIds), [editedIds])
  const snapshot = useMemo<LiveScriptDraft>(() => ({
    config, segments, products, editedIds: editedIdList, personaOn, resultOrigin, showResult,
  }), [config, segments, products, editedIdList, personaOn, resultOrigin, showResult])
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const latestSnapshotRef = useRef(snapshot)
  latestSnapshotRef.current = snapshot
  const onWork = useCallback(() => setView('work'), [])
  const applyNormalized = useCallback((next: LiveScriptDraft) => {
    setConfig(next.config)
    setSegments(next.segments.map((segment) => ({ ...segment })))
    setProducts(next.products.map((product) => ({ ...product })))
    setEditedIds(new Set(next.editedIds))
    setPersonaOn(next.personaOn)
    setResultOrigin(next.resultOrigin)
    setShowResult(next.showResult)
  }, [])
  const store = useScriptPersistence<LiveScriptDraft>({
    context, actions, pageId: 'live-script', pageLabel: '直播脚本', draftId: 'live-script:current',
    snapshot, snapshotJson, composing,
    normalize: normalizeLiveDraft,
    applyNormalized,
    titleOf: liveDraftTitle,
    summaryOf: liveDraftSummary,
    referenceTextOf: liveReferenceText,
    onWork,
  })
  const { history } = store

  function updateConfig(patch: Partial<ScriptDraftConfig>) {
    setConfig((prev) => ({ ...prev, ...patch }))
  }

  function updateSegment(id: string, patch: Partial<RestoredLiveSegment>) {
    setSegments((prev) => prev.map((seg) => (seg.id === id ? { ...seg, ...patch } : seg)))
    setEditedIds((prev) => {
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }

  function addSegment() {
    setShowResult(true)
    setSegments((prev) => [
      ...prev,
      {
        id: nextLocalId('l', prev),
        name: `新环节 ${prev.length + 1}`,
        purpose: '',
        spoken: '',
        action: '',
      },
    ])
  }

  function removeSegment(id: string) {
    setSegments((prev) => prev.filter((seg) => seg.id !== id))
    setEditedIds((prev) => {
      if (!prev.has(id)) return prev
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }

  function addProduct() {
    setProducts((prev) => [...prev, { id: nextLocalId('p', prev), name: '', note: '' }])
  }

  function updateProduct(id: string, patch: Partial<RestoredLiveProduct>) {
    setProducts((prev) => prev.map((product) => (product.id === id ? { ...product, ...patch } : product)))
  }

  function removeProduct(id: string) {
    setProducts((prev) => prev.filter((product) => product.id !== id))
  }

  function resetAll() {
    if (runState === 'running') {
      announce('正在执行中，请先取消本次执行再重置。', 'warning')
      return
    }
    setConfig(createInitialConfig('live', undefined))
    setSegments([])
    setProducts([])
    setEditedIds(new Set())
    setAdvancedOpen(false)
    setBreakdownOpen(false)
    setPrompterOpen(false)
    setPersonaOn(false)
    setView('work')
    setShowResult(false)
    setResultOrigin('manual')
    setRunState('idle')
    setRunMessage('')
    setHandoffState('idle')
    announce('已重置为空白草稿。', 'info')
  }

  function buildLiveInput(taskMode: 'generate' | 'rewrite', target?: RestoredLiveSegment) {
    const params: Record<string, string> = {
      structureNames: resolveStructures('live', config.goal).find(item => item.id === config.structureId)?.segments.map(s => s.name).join(' → ') ?? '',
      durationSec: String(config.durationSec),
      durationLabel: durationLabelOf('live', config.durationSec),
      goal: config.goal,
      platform: config.platform,
      structureId: config.structureId,
      customStructure: config.customStructure.trim(),
      intro: config.intro.trim(),
      audience: config.audience.trim(),
      sellingPoints: config.sellingPoints.trim(),
      pain: config.pain.trim(),
      strength: String(config.strength),
      strengthLabel: strengthText(config.strength),
      mustWords: config.mustWords.trim(),
      bannedWords: config.bannedWords.trim(),
      refGood: config.refGood.trim(),
      refCompetitor: config.refCompetitor.trim(),
      offer: config.offer.trim(),
      interactionNodes: String(config.interactionNodes),
      products: products
        .filter((item) => item.name.trim() || item.note.trim())
        .map((item, index) => `${index + 1}. ${item.name.trim() || '未命名商品'}${item.note.trim() ? ` — ${item.note.trim()}` : ''}`)
        .join('；')
        .slice(0, 4000),
      personaOn: String(personaOn),
      currentSegments: segments
        .map((seg, index) => `${index + 1}. ${seg.name.trim() || '未命名环节'}：${seg.spoken.trim()}`)
        .join('\n')
        .slice(0, 6000),
      ...(target ? {
        targetName: target.name,
        targetPurpose: target.purpose,
        targetAction: target.action,
      } : {}),
    }
    const productText = scriptRefDisplay(productRef) || (prefill?.productText ?? '').trim() || config.product.trim()
    const personaText = personaOn ? (scriptRefDisplay(personaRef) || (prefill?.personaText ?? '').trim()) : ''
    const form = {
      topic: config.product.trim(),
      productRefId: productRef?.id ?? '',
      productText,
      personaRefId: personaOn ? (personaRef?.id ?? '') : '',
      personaText,
      goal: config.goal,
      platform: config.platform,
      params,
    }
    const base: StudioExecutionInput & {actionId: string} = {
      pageId: 'live-script',
      actionId: `live-script:${taskMode}`,
      methodId: 'live-script',
      mode: taskMode,
      form,
      product: productRef,
      persona: personaOn ? personaRef : null,
      goal: config.goal,
      goalLabel: config.goal,
      platform: config.platform,
      params,
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
    }
    if (taskMode === 'rewrite' && target) {
      return { ...base, targetItemId: target.id, targetText: target.spoken.trim() }
    }
    return base
  }

  async function runLiveTask(taskMode: 'generate' | 'rewrite', target?: RestoredLiveSegment) {
    const adapter = context?.execution
    if (!adapter) {
      announce('当前宿主未提供 AI 执行入口，未执行生成；可继续手动编辑当前草稿。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    if (taskMode === 'generate' && !config.product.trim()) {
      announce('先写下本场要卖的产品或主题。', 'warning')
      return
    }
    if (taskMode === 'rewrite' && (!target?.spoken.trim() || !segments.some((seg) => seg.id === target.id))) {
      announce('请先选中已有口播的直播环节。', 'warning')
      return
    }
    const fresh = adapter.status()
    if (fresh.state !== 'ready') {
      const reason = fresh.reason || '当前空间尚未配置可用模型。'
      setRunState('error')
      setRunMessage(`AI 执行未就绪：${reason}`)
      announce(reason, 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    setHandoffState('idle')
    setRunState('running')
    const targetIndex = target ? segments.findIndex((seg) => seg.id === target.id) : -1
    setRunMessage(taskMode === 'rewrite' && target
      ? `正在改写第 ${targetIndex + 1} 章口播…`
      : '正在调用官方 AI 生成直播脚本…')
    const input = buildLiveInput(taskMode, target)
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有脚本保留。')
        notify(actions, '已取消本次执行，输入与现有脚本保留。', 'info')
        return
      }
      const status = outcome.status
      if (status === 'failed' || status === 'rejected') {
        const reason = outcome.error || outcome.message || '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${reason}。现有脚本未改变。`)
        notify(actions, `执行失败：${reason}`, 'error')
        return
      }
      if (status === 'cancelled') {
        const message = outcome.error || '已取消本次执行，输入与现有脚本保留。'
        setRunState('cancelled')
        setRunMessage(message)
        notify(actions, message, 'info')
        return
      }
      if (status !== 'completed') {
        const message = outcome.message || outcome.error || '任务尚未完成，等待官方会话返回。'
        setRunState('pending')
        setRunMessage(`任务尚未完成（${pendingStatusLabel(status)}）：${message} 现有脚本未改变。`)
        notify(actions, message, 'info')
        return
      }
      const latestBase = latestSnapshotRef.current
      if (JSON.stringify(latestBase) !== snapshotJson) throw Error('生成期间草稿有变更，请在官方会话查看候选')
      const items = scriptItems(outcome)
      const source = aiSourceFromOutcome(outcome)
      if (taskMode === 'rewrite' && target) {
        const liveTarget = latestBase.segments.find((seg) => seg.id === target.id)
        if (!liveTarget) {
          setRunState('error')
          setRunMessage('目标环节已不存在，结果未回填；现有脚本未改变。')
          notify(actions, '目标环节已不存在，结果未回填。', 'error')
          return
        }
        const replacement = items[0]
        if (!window.confirm(`仅替换选中环节的口播？\n\n${replacement}`)) {
          setRunState('done')
          setRunMessage('未采用改写，原稿已保留。可在官方会话查看候选。')
          return
        }
        const nextSegments = latestBase.segments.map((seg) =>
          seg.id === target.id ? { ...seg, spoken: replacement.slice(0, 20000) } : seg,
        )
        const nextDraft = normalizeLiveDraft({
          ...latestBase,
          segments: nextSegments,
          editedIds: latestBase.editedIds.filter((id) => id !== target.id),
          resultOrigin: 'ai',
          showResult: true,
        })
        applyNormalized(nextDraft)
        const saved = await store.persistCompletedVersion(nextDraft, source, '局部改写')
        const currentIndex = latestBase.segments.findIndex((seg) => seg.id === target.id)
        const note = `已改写第 ${currentIndex + 1} 章口播，其余环节保持原样。`
        const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
        setRunState(saved ? 'done' : 'error')
        setRunMessage(`${note}${savedNote}`)
        notify(actions, `${note}${savedNote}`, saved ? 'ok' : 'error')
        return
      }
      const stamp = Date.now()
      const generated = items.map((text, index) => ({ ...JSON.parse(text), id: `ai-l-${stamp}-${index}` }))
      if (segments.length && !window.confirm(`采用 ${generated.length} 个新环节，替换当前脚本？\n${generated.map(s => s.name).join(' → ')}`)) {
        setRunState('done')
        setRunMessage('未采用新环节，原稿已保留。可在官方会话查看候选。')
        return
      }
      const nextDraft = normalizeLiveDraft({
        ...latestBase,
        segments: generated,
        editedIds: [],
        resultOrigin: 'ai',
        showResult: true,
      })
      applyNormalized(nextDraft)
      const saved = await store.persistCompletedVersion(nextDraft, source, '官方 AI 生成')
      const countNote = `已回填 ${nextDraft.segments.length} 个直播环节。`
      const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'done' : 'error')
      setRunMessage(`${countNote}${savedNote}`)
      notify(actions, `${countNote}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有脚本保留。')
        notify(actions, '已取消本次执行，输入与现有脚本保留。', 'info')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有脚本未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  async function handleHandoff() {
    if (!actions?.bringToConversation || handoffState === 'sending' || runState === 'running') return
    if (!config.product.trim() && segments.length === 0) {
      announce('请先填写产品或主题，或手动添加直播环节。', 'warning')
      return
    }
    setHandoffState('sending')
    const product = config.product.trim()
    const ok = await handoffDraft(actions, {
      pageId: 'live-script',
      methodId: 'live-script',
      title: `直播脚本：${product || '未命名主题'}`,
      draftText: buildLiveDraftText(config, segments, products),
      context,
      items: segments.map((seg) => ({ id: seg.id, text: seg.spoken.trim() || seg.name.trim() })),
      selectedItemIds: segments.map((seg) => seg.id),
      mode: 'generate',
    })
    setHandoffState(ok ? 'done' : 'error')
    announce(
      ok ? '已仅把草稿带到 AI 对话（未自动发送，请在对话中确认）。' : '未能带入 AI 对话，当前草稿已保留。',
      ok ? 'ok' : 'error',
    )
  }

  const prompterItems: PrompterItem[] = segments.map((seg) => ({
    id: seg.id,
    name: seg.name,
    spoken: seg.spoken,
    aside: seg.action,
    purpose: seg.purpose,
  }))
  const productLabel = config.product.trim() || '未填写主题'
  const canHandoff = handoffAvailable && Boolean(config.product.trim() || segments.length > 0)
  const running = runState === 'running'

  return (
    <RestoredRoot pageId="live-script" className="slr-root slr-root--live" labelledBy={titleId}>
      <ScriptPageHeader
        titleId={titleId}
        mode="live"
        view={view}
        onViewChange={setView}
        personaOn={personaOn}
        onTogglePersona={() => {
          const next = !personaOn
          setPersonaOn(next)
          announce(next ? '已打开人设附加：本次执行会附带可用的人设引用或人设文本。' : '已关闭人设附加：本次执行不会附带人设。', 'info')
        }}
        onBack={actions?.onBack}
      />
      <RestoredBody defaultWidth={1240} minWidth={720}>
        <div className="slr-script">
          <div className="slr-page">
          <NoticeBar notice={notice} />
          <RunNotice runState={runState} message={runMessage} />
          {view === 'history' ? (
            <div role="tabpanel" aria-label="直播脚本历史">
              <StudioHistoryView
                pageLabel="直播脚本"
                entries={history.entries}
                status={history.status}
                error={history.error}
                saving={history.saving}
                conflict={history.conflict}
                onSaveCurrent={() => void store.saveCurrentVersion()}
                onRetry={() => void history.reload()}
                onRestore={store.restoreEntry}
                onAdopt={(entry) => void store.adoptEntry(entry)}
                onContinue={store.handleContinue}
                onReference={(entry) => void store.handleReference(entry)}
                onDelete={(id) => void store.handleDeleteEntry(id)}
                onClear={() => void store.handleClearHistory()}
              />
            </div>
          ) : (
            <div
              className="slr-stack"
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={() => setComposing(false)}
            >
              {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
                <StudioToastStack
                  items={[{
                    id: 'live-draft-error',
                    tone: 'error',
                    text: `草稿保存状态：${history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}`,
                  }]}
                />
              ) : null}
              <ScriptInputForm
                mode="live"
                config={config}
                onConfigChange={updateConfig}
                advancedOpen={advancedOpen}
                onToggleAdvanced={() => setAdvancedOpen((value) => !value)}
                breakdownOpen={breakdownOpen}
                onToggleBreakdown={() => setBreakdownOpen((value) => !value)}
                executionReady={executionReady}
                executionReason={executionReason}
                running={running}
                handoffAvailable={handoffAvailable}
                canHandoff={canHandoff}
                handoffSending={handoffState === 'sending'}
                onGenerate={() => void runLiveTask('generate')}
                onCancel={() => abortRef.current?.abort()}
                onHandoff={() => void handleHandoff()}
                onReset={resetAll}
                liveProducts={products}
                onAddProduct={addProduct}
                onUpdateProduct={updateProduct}
                onRemoveProduct={removeProduct}
              />

              {(segments.length > 0 || showResult) ? (
              <section className="slr-result" aria-label="直播脚本结果区">
                <LiveResultHeader
                  productLabel={productLabel}
                  config={config}
                  resultOrigin={resultOrigin}
                  segmentsCount={segments.length}
                  productsCount={products.length}
                  onAddSegment={addSegment}
                  onOpenPrompter={() => setPrompterOpen(true)}
                  onCopyAll={() => void copyToClipboard(buildLiveCopyText(segments), announce)}
                />

                <LiveWorkspaceView
                  product={config.product}
                  segments={segments}
                  editedIds={editedIds}
                  rewriteAvailable={executionReady}
                  running={running}
                  onAdd={addSegment}
                  onRemove={removeSegment}
                  onUpdate={updateSegment}
                  onCopy={(text) => void copyToClipboard(text, announce)}
                  onAlternate={(seg) => void runLiveTask('rewrite', seg)}
                  onOpenPrompter={() => setPrompterOpen(true)}
                />

                <ProcessPanel mode="live" phase={runState} originAi={resultOrigin === 'ai'} />
              </section>
              ) : null}
            </div>
          )}

          {prompterOpen && segments.length ? (
            <TeleprompterOverlay
              mode="live"
              product={config.product}
              items={prompterItems}
              onClose={() => setPrompterOpen(false)}
            />
          ) : null}
          </div>
        </div>
      </RestoredBody>
    </RestoredRoot>
  )
}
