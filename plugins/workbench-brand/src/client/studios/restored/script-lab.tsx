/**
 * Restored main-branch UI for 视频脚本 / 直播脚本.
 *
 * The primary action executes through the host-owned `context.execution`
 * adapter and only backfills a completed result. Drafts are stored through the
 * injected `studioStorage` history controller; handing a draft to the official
 * conversation remains an explicit secondary action and never auto-sends.
 */
import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { Button, ConfirmDialog } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  RestoredBody,
  RestoredRoot,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  StudioHistoryView,
  useStudioDeliveryHistoryFocus,
} from './shared/history.tsx'
import { StudioCandidateReview } from './shared/candidate/review.tsx'
import { StudioActionBar } from './shared/studio-ui.tsx'
import { StudioToastStack } from './shared/StudioToast.tsx'
import { Icon } from './script-lab/icons.tsx'
import { TeleprompterOverlay } from './script-lab/teleprompter.tsx'
import {
  buildLiveCopyText,
  buildLiveDraftText,
  buildVideoCopyText,
  buildVideoDraftText,
  createInitialConfig,
  liveDraftSummary,
  liveDraftTitle,
  liveReferenceText,
  moveItemById,
  nextLocalId,
  normalizeLiveDraft,
  normalizeVideoDraft,
  pickScriptRef,
  scriptRefDisplay,
  videoDraftSummary,
  videoDraftTitle,
  videoReferenceText,
} from './script-lab/model.ts'
import type {
  LiveScriptDraft,
  PageView,
  PrompterItem,
  RestoredLiveProduct,
  RestoredLiveScriptStudioProps,
  RestoredLiveSegment,
  RestoredVideoScriptStudioProps,
  RestoredVideoSegment,
  ScriptDraftConfig,
  VideoScriptDraft,
} from './script-lab/types.ts'
import { useScriptPersistence } from './script-lab/hooks/use-script-persistence.ts'
import { useScriptNotice } from './script-lab/hooks/use-script-notice.ts'
import { useVideoScriptExecution } from './script-lab/hooks/use-video-script-execution.ts'
import { useLiveScriptExecution } from './script-lab/hooks/use-live-script-execution.ts'
import { useScriptRunSnapshot } from './script-lab/hooks/use-script-run.ts'
import { useLiveScriptUndo, useVideoScriptUndo } from './script-lab/hooks/use-script-undo.ts'
import {
  buildLiveDownloadMarkdown,
  buildVideoDownloadMarkdown,
  copyScriptText,
  downloadTextFile,
  scriptDownloadName,
  spokenScriptText,
} from './script-lab/export.ts'
import { summarizeScriptDurations } from './script-lab/timing.ts'
import { LiveResultHeader } from './script-lab/views/live-result.tsx'
import { ScriptInputForm } from './script-lab/views/input-form.tsx'
import { NoticeBar, RunNotice } from './script-lab/views/notice.tsx'
import { ScriptPageHeader } from './script-lab/views/page-header.tsx'
import { ProcessPanel } from './script-lab/views/process-panel.tsx'
import {
  VideoBreakdownView,
  VideoResultHeader,
  type OutputTabOption,
  type ScriptOutputTab,
} from './script-lab/views/video-result.tsx'
import { VideoWorkspaceView } from './script-lab/workspaces/video-workspace.tsx'
import { LiveWorkspaceView } from './script-lab/workspaces/live-workspace.tsx'
import {
  RESTORED_PAGE_CSS,
  ScriptHistoryConfirm,
  type HistoryConfirm,
} from './script-lab/history-confirm.tsx'

export type {
  RestoredLiveProduct,
  RestoredLiveScriptStudioProps,
  RestoredLiveSegment,
  RestoredVideoScriptStudioProps,
  RestoredVideoSegment,
} from './script-lab/types.ts'

/* ------------------------------------------------------------------ */
/* Exported page: 视频脚本                                             */
/* ------------------------------------------------------------------ */

export function RestoredVideoScriptStudio(props: RestoredVideoScriptStudioProps) {
  const { context, actions, initialSegments, injectStyle = true, runSnapshot: hostRunSnapshot } = props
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
  const [showResult, setShowResult] = useState(() => (initialSegments?.length ?? 0) > 0)
  const [phonePreviewOpen, setPhonePreviewOpen] = useState(() => (initialSegments?.length ?? 0) > 0)
  const [resultOrigin, setResultOrigin] = useState<'manual' | 'ai'>('manual')
  const [prompterOpen, setPrompterOpen] = useState(false)
  const [composing, setComposing] = useState(false)
  const [viewMode, setViewMode] = useState<'original' | 'reference'>('original')
  const [outputTab, setOutputTab] = useState<ScriptOutputTab>('script')
  const { notice, announce } = useScriptNotice(actions)
  const [historyConfirm, setHistoryConfirm] = useState<HistoryConfirm<VideoScriptDraft> | null>(null)
  const [resetConfirm, setResetConfirm] = useState(false)
  useEffect(() => {
    if (viewMode === 'reference') {
      setOutputTab('breakdown')
    } else {
      setOutputTab((tab) => (tab === 'breakdown' ? 'script' : tab))
    }
  }, [viewMode])
  const handoffAvailable = typeof actions?.bringToConversation === 'function'
  const execution = context?.execution
  const runSnapshot = useScriptRunSnapshot(execution, hostRunSnapshot)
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
  const durationSummary = useMemo(() => summarizeScriptDurations(segments), [segments])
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
  const {
    runState, runMessage, handoffState, breakdownRunning, running, abortRef, resetRun,
    runTask: runVideoTask, runBreakdown: runVideoBreakdown, handoff: handleHandoff,
    review, reviewing, applyCandidate, discardCandidate, noteUndo,
  } = useVideoScriptExecution({
    context, actions, config, segments, breakdown, material, purposeAuto, personaOn, viewMode,
    productRef, personaRef, snapshot, snapshotJson, applyNormalized,
    persistCompletedVersion: store.persistCompletedVersion,
    announce, setOutputTab,
  })
  const undo = useVideoScriptUndo(snapshot, applyNormalized, {
    blocked: running || reviewing || runState === 'pending' || view === 'history',
    onUndone: noteUndo,
  })
  function updateConfig(patch: Partial<ScriptDraftConfig>) {
    setConfig((prev) => ({ ...prev, ...patch }))
  }

  function updateSegment(id: string, patch: Partial<RestoredVideoSegment>) {
    undo.remember('编辑分镜')
    setSegments((prev) => prev.map((seg) => (seg.id === id ? { ...seg, ...patch } : seg)))
    setEditedIds((prev) => {
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }

  function moveSegment(id: string, direction: -1 | 1) {
    undo.remember(direction === -1 ? '上移分镜' : '下移分镜')
    setSegments((prev) => moveItemById(prev, id, direction))
  }

  function addSegment() {
    undo.remember('新增分镜')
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
    undo.remember('删除分镜')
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
    setHistoryConfirm(null)
    setResetConfirm(false)
    undo.clear()
    resetRun()
    announce('已重置为空白草稿。', 'info')
  }

  function requestReset() {
    if (runState === 'running') {
      resetAll()
      return
    }
    setResetConfirm(true)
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
    void copyScriptText(spokenScriptText(segments), announce)
  }
  function handleDownload() {
    const body = buildVideoDownloadMarkdown(segments, config.product)
    if (!body.trim()) {
      announce('还没有可下载的口播稿，请先填写或生成口播稿。', 'warning')
      return
    }
    const ok = downloadTextFile(scriptDownloadName(config.product, 'video'), body)
    announce(
      ok ? '已开始下载口播稿与拍摄分镜。' : '当前环境不支持本地下载，请使用「复制全文」保存口播稿与分镜。',
      ok ? 'ok' : 'warning',
    )
  }
  const productLabel = config.product.trim() || '未填写主题'
  const canHandoff = handoffAvailable && !reviewing && Boolean(config.product.trim() || material.trim() || segments.length > 0)
  const originalVariant = viewMode === 'original' ? 'primary' : 'secondary'
  const referenceVariant = viewMode === 'reference' ? 'primary' : 'secondary'
  const videoPrimaryLabel = breakdownRunning
    ? '正在拆解参考稿…'
    : running
      ? '正在生成视频脚本…'
      : reviewing
        ? '有候选待复核'
        : executionReady
          ? viewMode === 'reference' ? '用我的素材写稿' : '生成视频脚本'
          : 'AI 执行未就绪'
  const videoReferenceRequired = viewMode === 'reference' && !config.refCompetitor.trim()
  const videoBreakdownRequired = viewMode === 'reference' && breakdown.length === 0
  const videoPrimaryDisabled = !executionReady || (!config.product.trim() && !material.trim()) || running || reviewing || videoReferenceRequired || videoBreakdownRequired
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
  const resultHint = `${segments.length
    ? resultOrigin === 'ai'
      ? '以下脚本由官方会话返回并回填，可继续手动编辑；未回传的时间码、评审与指标不展示。'
      : '以下内容由你在本页手动编辑；填写主题后可直接生成，结果会回填到这里。'
    : viewMode === 'reference'
      ? '拆解参考稿的结构后，用你自己的主题与素材生成口播稿；参考稿里的事实、身份与措辞不会写进成稿。'
      : '在左侧写下主题与素材，生成后口播稿会回填到这里；也可以直接在分镜表里手动添加和编辑。'} 本页只输出脚本文本，不生成视频成片。`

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
        {...undo.header}
      />
      <RestoredBody defaultWidth={1240} minWidth={720}>
        <div className="slr-page" data-redesign-page="video-script">
          <NoticeBar notice={notice} />
          <RunNotice runState={runState} message={runMessage} />
          {view === 'history' ? (
            <div role="tabpanel" aria-label="视频脚本历史">
              <StudioHistoryView
                pageId="video-script"
                pageLabel="视频脚本"
                entries={history.entries}
                status={history.status}
                error={history.error}
                saving={history.saving}
                conflict={history.conflict}
                onSaveCurrent={() => void store.saveCurrentVersion()}
                onRetry={() => void history.reload()}
                onRestore={(entry) => {
                  if (store.isDirty()) setHistoryConfirm({ kind: 'restore', entry })
                  else store.restoreEntry(entry)
                }}
                onAdopt={(entry) => void store.adoptEntry(entry)}
                onContinue={store.handleContinue}
                onReference={(entry) => void store.handleReference(entry)}
                onDelete={(id) => setHistoryConfirm({ kind: 'delete', id })}
                onClear={() => setHistoryConfirm({ kind: 'clear' })}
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
                  <Button
                    role="tab"
                    size="sm"
                    variant={originalVariant}
                    aria-selected={viewMode === 'original'}
                    onClick={() => setViewMode('original')}
                  >
                    <Icon name="sparkles" size={13} />
                    原创口播
                  </Button>
                  <Button
                    role="tab"
                    size="sm"
                    variant={referenceVariant}
                    aria-selected={viewMode === 'reference'}
                    onClick={() => setViewMode('reference')}
                  >
                    <Icon name="refresh" size={13} />
                    爆款复刻
                  </Button>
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
                    reviewPending={reviewing}
                    handoffAvailable={handoffAvailable}
                    canHandoff={canHandoff}
                    handoffSending={handoffState === 'sending'}
                    onGenerate={() => void runVideoTask('generate')}
                    onCancel={() => abortRef.current?.abort()}
                    onHandoff={() => void handleHandoff()}
                    onReset={requestReset}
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
                      durationSummary={segments.length ? durationSummary : undefined}
                      hasSpoken={segments.some((segment) => segment.spoken.trim().length > 0)}
                      outputTabs={outputTabs}
                      activeOutputTab={activeOutputTab}
                      resultHint={resultHint}
                      onSelectTab={setOutputTab}
                      onAddSegment={addSegment}
                      onOpenPrompter={() => setPrompterOpen(true)}
                      onCopyAll={() => void copyScriptText(buildVideoCopyText(segments), announce)}
                      onCopySpoken={handleCopySpoken}
                      onDownload={handleDownload}
                    />

                    {review ? (
                      <StudioCandidateReview
                        heading="AI 候选 · 待复核"
                        description="AI 返回先进入候选区；只有你点击「采用」才会改动当前稿，「放弃」不会修改当前稿。"
                        items={[review]}
                        onApply={(id) => {
                          if (review.id === id) {
                            undo.remember('采用 AI 候选')
                            void applyCandidate()
                          }
                        }}
                        onDiscard={(id) => {
                          if (review.id === id) discardCandidate()
                        }}
                      />
                    ) : null}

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
                          onMove={moveSegment}
                          onUpdate={updateSegment}
                          onCopy={(text) => void copyScriptText(text, announce)}
                          onAlternate={(seg) => void runVideoTask('rewrite', seg)}
                        />
                      </section>
                    )}

                    <StudioActionBar className="slr-actions">
                      {running ? (
                        <Button
                          onClick={() => abortRef.current?.abort()}
                        >
                          取消执行
                        </Button>
                      ) : null}
                      <Button
                        data-script-handoff=""
                        disabled={!canHandoff || handoffState === 'sending' || running}
                        title={
                          !handoffAvailable
                            ? '当前宿主未提供 AI 对话交接入口'
                            : !canHandoff
                              ? reviewing
                                ? '请先采用或放弃当前候选'
                                : '先填写产品或主题，或手动添加内容'
                              : '仅把当前草稿带到官方 AI 对话（不会自动发送）'
                        }
                        onClick={() => void handleHandoff()}
                      >
                        <Icon name="copy" size={13} />
                        {handoffState === 'sending' ? '正在带入 AI 对话…' : '仅带到 AI 对话'}
                      </Button>
                      <Button variant="primary"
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
                      </Button>
                    </StudioActionBar>
                  </div>

                  {(segments.length > 0 || showResult || reviewing) ? (
                    <ProcessPanel
                      mode="video"
                      phase={runState}
                      originAi={resultOrigin === 'ai'}
                      runSnapshot={runSnapshot}
                      reviewing={reviewing}
                    />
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
      <ScriptHistoryConfirm
        pending={historyConfirm}
        onCancel={() => setHistoryConfirm(null)}
        onConfirm={(action) => {
          setHistoryConfirm(null)
          if (action.kind === 'restore') store.restoreEntry(action.entry)
          else if (action.kind === 'delete') void store.handleDeleteEntry(action.id)
          else void store.handleClearHistory()
        }}
      />
      <ConfirmDialog
        open={resetConfirm}
        onClose={() => setResetConfirm(false)}
        onConfirm={() => {
          setResetConfirm(false)
          resetAll()
        }}
        title="重置为空白草稿？"
        message="当前主题、口播稿、分镜、素材与拆解会从当前页面清除；已保存的历史版本和原会话不会被删除。"
        confirmLabel="重置草稿"
        cancelLabel="取消"
        tone="danger"
      />
    </RestoredRoot>
  )
}

export function RestoredLiveScriptStudio(props: RestoredLiveScriptStudioProps) {
  const { context, actions, initialSegments, initialProducts, injectStyle = true, runSnapshot: hostRunSnapshot } = props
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
  const { notice, announce } = useScriptNotice(actions)
  const [historyConfirm, setHistoryConfirm] = useState<HistoryConfirm<LiveScriptDraft> | null>(null)
  const [resetConfirm, setResetConfirm] = useState(false)
  const handoffAvailable = typeof actions?.bringToConversation === 'function'
  const execution = context?.execution
  const runSnapshot = useScriptRunSnapshot(execution, hostRunSnapshot)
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
  const durationSummary = useMemo(() => summarizeScriptDurations(segments), [segments])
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
  const {
    runState, runMessage, handoffState, running, abortRef, resetRun,
    runTask: runLiveTask, handoff: handleHandoff,
    review, reviewing, applyCandidate, discardCandidate, noteUndo,
  } = useLiveScriptExecution({
    context, actions, config, segments, products, personaOn, productRef, personaRef,
    snapshot, snapshotJson, applyNormalized,
    persistCompletedVersion: store.persistCompletedVersion,
    announce,
  })
  const undo = useLiveScriptUndo(snapshot, applyNormalized, {
    blocked: running || reviewing || runState === 'pending' || view === 'history',
    onUndone: noteUndo,
  })
  function updateConfig(patch: Partial<ScriptDraftConfig>) {
    setConfig((prev) => ({ ...prev, ...patch }))
  }

  function updateSegment(id: string, patch: Partial<RestoredLiveSegment>) {
    undo.remember('编辑环节')
    setSegments((prev) => prev.map((seg) => (seg.id === id ? { ...seg, ...patch } : seg)))
    setEditedIds((prev) => {
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }

  function moveSegment(id: string, direction: -1 | 1) {
    undo.remember(direction === -1 ? '上移环节' : '下移环节')
    setSegments((prev) => moveItemById(prev, id, direction))
  }

  function addSegment() {
    undo.remember('新增环节')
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
    undo.remember('删除环节')
    setSegments((prev) => prev.filter((seg) => seg.id !== id))
    setEditedIds((prev) => {
      if (!prev.has(id)) return prev
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }

  function addProduct() {
    undo.remember('新增商品')
    setProducts((prev) => [...prev, { id: nextLocalId('p', prev), name: '', note: '' }])
  }

  function updateProduct(id: string, patch: Partial<RestoredLiveProduct>) {
    undo.remember('编辑商品')
    setProducts((prev) => prev.map((product) => (product.id === id ? { ...product, ...patch } : product)))
  }

  function removeProduct(id: string) {
    undo.remember('删除商品')
    setProducts((prev) => prev.filter((product) => product.id !== id))
  }

  function moveProduct(id: string, direction: -1 | 1) {
    undo.remember(direction === -1 ? '上移商品' : '下移商品')
    setProducts((prev) => moveItemById(prev, id, direction))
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
    setHistoryConfirm(null)
    setResetConfirm(false)
    undo.clear()
    resetRun()
    announce('已重置为空白草稿。', 'info')
  }

  function requestReset() {
    if (runState === 'running') {
      resetAll()
      return
    }
    setResetConfirm(true)
  }

  const prompterItems: PrompterItem[] = segments.map((seg) => ({
    id: seg.id,
    name: seg.name,
    spoken: seg.spoken,
    aside: seg.action,
    purpose: seg.purpose,
  }))
  const productLabel = config.product.trim() || '未填写主题'
  const canHandoff = handoffAvailable && !reviewing && Boolean(config.product.trim() || segments.length > 0)
  function handleDownload() {
    const hasContent = segments.some((seg) => seg.name.trim() || seg.spoken.trim() || seg.action.trim())
    const body = buildLiveDownloadMarkdown(segments, config.product)
    if (!hasContent || !body.trim()) {
      announce('还没有可下载的直播脚本，请先填写或生成直播环节。', 'warning')
      return
    }
    const ok = downloadTextFile(scriptDownloadName(config.product, 'live'), body)
    announce(
      ok ? '已开始下载直播脚本。' : '当前环境不支持本地下载，请使用「复制全文」保存直播脚本。',
      ok ? 'ok' : 'warning',
    )
  }
  function togglePersona() {
    const next = !personaOn
    setPersonaOn(next)
    announce(next ? '已打开人设附加：本次执行会附带可用的人设引用或人设文本。' : '已关闭人设附加：本次执行不会附带人设。', 'info')
  }
  return (
    <RestoredRoot pageId="live-script" className="slr-root slr-root--live" labelledBy={titleId}>
      <ScriptPageHeader
        titleId={titleId}
        mode="live"
        view={view}
        onViewChange={setView}
        personaOn={personaOn}
        onTogglePersona={togglePersona}
        onBack={actions?.onBack}
        {...undo.header}
      />
      <RestoredBody defaultWidth={1240} minWidth={720}>
        <div className="slr-script">
          <div className="slr-page">
          <NoticeBar notice={notice} />
          <RunNotice runState={runState} message={runMessage} />
          {view === 'history' ? (
            <div role="tabpanel" aria-label="直播脚本历史">
              <StudioHistoryView
                pageId="live-script"
                pageLabel="直播脚本"
                entries={history.entries}
                status={history.status}
                error={history.error}
                saving={history.saving}
                conflict={history.conflict}
                onSaveCurrent={() => void store.saveCurrentVersion()}
                onRetry={() => void history.reload()}
                onRestore={(entry) => {
                  if (store.isDirty()) setHistoryConfirm({ kind: 'restore', entry })
                  else store.restoreEntry(entry)
                }}
                onAdopt={(entry) => void store.adoptEntry(entry)}
                onContinue={store.handleContinue}
                onReference={(entry) => void store.handleReference(entry)}
                onDelete={(id) => setHistoryConfirm({ kind: 'delete', id })}
                onClear={() => setHistoryConfirm({ kind: 'clear' })}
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
                reviewPending={reviewing}
                handoffAvailable={handoffAvailable}
                canHandoff={canHandoff}
                handoffSending={handoffState === 'sending'}
                onGenerate={() => void runLiveTask('generate')}
                onCancel={() => abortRef.current?.abort()}
                onHandoff={() => void handleHandoff()}
                onReset={requestReset}
                liveProducts={products}
                onAddProduct={addProduct}
                onUpdateProduct={updateProduct}
                onRemoveProduct={removeProduct}
                onMoveProduct={moveProduct}
              />

              {(segments.length > 0 || showResult || reviewing) ? (
              <section className="slr-result" aria-label="直播脚本结果区">
                <LiveResultHeader
                  productLabel={productLabel}
                  config={config}
                  resultOrigin={resultOrigin}
                  segmentsCount={segments.length}
                  productsCount={products.length}
                  durationSummary={segments.length ? durationSummary : undefined}
                  onAddSegment={addSegment}
                  onOpenPrompter={() => setPrompterOpen(true)}
                  onCopyAll={() => void copyScriptText(buildLiveCopyText(segments), announce)}
                  onDownload={handleDownload}
                />

                {review ? (
                  <StudioCandidateReview
                    heading="AI 候选 · 待复核"
                    description="AI 返回先进入候选区；只有你点击「采用」才会改动当前稿，「放弃」不会修改当前稿。"
                    items={[review]}
                    onApply={(id) => {
                      if (review.id === id) {
                        undo.remember('采用 AI 候选')
                        void applyCandidate()
                      }
                    }}
                    onDiscard={(id) => {
                      if (review.id === id) discardCandidate()
                    }}
                  />
                ) : null}

                <LiveWorkspaceView
                  product={config.product}
                  segments={segments}
                  editedIds={editedIds}
                  rewriteAvailable={executionReady}
                  running={running}
                  onAdd={addSegment}
                  onRemove={removeSegment}
                  onMove={moveSegment}
                  onUpdate={updateSegment}
                  onCopy={(text) => void copyScriptText(text, announce)}
                  onAlternate={(seg) => void runLiveTask('rewrite', seg)}
                  onOpenPrompter={() => setPrompterOpen(true)}
                />

                <ProcessPanel
                  mode="live"
                  phase={runState}
                  originAi={resultOrigin === 'ai'}
                  runSnapshot={runSnapshot}
                  reviewing={reviewing}
                />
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
      <ScriptHistoryConfirm
        pending={historyConfirm}
        onCancel={() => setHistoryConfirm(null)}
        onConfirm={(action) => {
          setHistoryConfirm(null)
          if (action.kind === 'restore') store.restoreEntry(action.entry)
          else if (action.kind === 'delete') void store.handleDeleteEntry(action.id)
          else void store.handleClearHistory()
        }}
      />
      <ConfirmDialog
        open={resetConfirm}
        onClose={() => setResetConfirm(false)}
        onConfirm={() => {
          setResetConfirm(false)
          resetAll()
        }}
        title="重置为空白草稿？"
        message="当前主题、直播环节、商品与手写备注会从当前页面清除；已保存的历史版本和原会话不会被删除。"
        confirmLabel="重置草稿"
        cancelLabel="取消"
        tone="danger"
      />
    </RestoredRoot>
  )
}
