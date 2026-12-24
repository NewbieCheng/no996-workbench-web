import { useCallback, useEffect, useRef, useState } from 'react'
import { LoaderCircle, Plus, RefreshCw, Send, ShieldCheck, X } from 'lucide-react'
import { acquireSharedStyle, Pressable } from '../../../../../shared/workbench-ui/client/ui.tsx'
import type { StudioBatchTemplateId } from '../../../../../shared/studio-batch-templates.ts'
import {
  BatchRequestError,
  adoptStudioBatchCandidate,
  confirmStudioBatch,
  getStudioBatchStatus,
  previewStudioBatch,
  type BatchStatus,
  type BatchStatusRow,
} from './studioBatchApi.ts'
import {
  MAX_ROWS,
  appendDraftRow,
  buildRawRows,
  buildTemplateDrafts,
  changeDraftAction,
  errorText,
  freshDraft,
  pageName,
  previewMetadata,
  readSavedMutation,
  removeDraftRow,
  saveMutation,
  toggleDraftDependency,
  updateDraftRow,
  type DraftRow,
} from './batch/model.ts'
import { BTN, CARD, MUTED, OVERLAY, PILL, PRIMARY } from './batch/styles.ts'
import { BatchDraftRowCard } from './batch/BatchDraftRowCard.tsx'
import { BatchLeadSection } from './batch/BatchLeadSection.tsx'
import { BatchPreviewSection } from './batch/BatchPreviewSection.tsx'
import { BatchStatusView } from './batch/BatchStatusView.tsx'
import { BatchTemplateSection } from './batch/BatchTemplateSection.tsx'

export interface StudioBatchPanelProps {
  readonly open: boolean
  readonly onClose: () => void
  readonly leadSessionId?: string
  readonly spaceId?: string | null
  readonly onOpenSession?: (rootSessionId: string, memberId?: string) => void
  readonly onRootAccepted?: (rootSessionId: string) => void
  readonly onAdopted?: (pageId: string, result: { versionId: string | null; revision: number; title: string; kind: string }) => void
  /** Official active session ids from the current space for distinguishing model_running vs task_active. */
  readonly runningSessionIds?: readonly string[]
}

export function StudioBatchPanel({
  open, onClose, leadSessionId, spaceId, onOpenSession, onRootAccepted, onAdopted, runningSessionIds = [],
}: StudioBatchPanelProps) {
  const [drafts, setDrafts] = useState<DraftRow[]>(() => [freshDraft()])
  const [templateTopic, setTemplateTopic] = useState('')
  const [templateDraftText, setTemplateDraftText] = useState('')
  const [templateCriteria, setTemplateCriteria] = useState('')
  const [leadChoice, setLeadChoice] = useState<'current' | 'new'>(leadSessionId ? 'current' : 'new')
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof previewStudioBatch>> | null>(null)
  const [localErrors, setLocalErrors] = useState<string[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmBlocked, setConfirmBlocked] = useState(false)
  const [confirmNotice, setConfirmNotice] = useState('')
  const [savedMutationId, setSavedMutationId] = useState(() => readSavedMutation(spaceId))
  const [status, setStatus] = useState<BatchStatus | null>(null)
  const [statusLoading, setStatusLoading] = useState(false)
  const [statusError, setStatusError] = useState('')
  const [adoption, setAdoption] = useState<Record<string, { state: 'adopting' | 'ok' | 'error'; message: string }>>({})
  const [templateApplied, setTemplateApplied] = useState<StudioBatchTemplateId | null>(null)
  const mutationRef = useRef('')
  const statusBusyRef = useRef(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    const releaseShared = acquireSharedStyle()
    return () => {
      mountedRef.current = false
      releaseShared()
    }
  }, [])

  useEffect(() => {
    if (!leadSessionId) setLeadChoice('new')
    else setLeadChoice((current) => current === 'new' ? current : 'current')
  }, [leadSessionId])

  useEffect(() => {
    if (!spaceId) return
    if (savedMutationId) {
      saveMutation(spaceId, savedMutationId)
      return
    }
    const stored = readSavedMutation(spaceId)
    if (!stored) return
    setSavedMutationId(stored)
    setStatus(null)
    setStatusError('')
  }, [spaceId, savedMutationId])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const activeLeadSessionId = leadChoice === 'current' && leadSessionId ? leadSessionId : undefined

  const loadStatus = useCallback(async (id: string) => {
    if (!id || statusBusyRef.current) return
    statusBusyRef.current = true
    setStatusLoading(true)
    setStatusError('')
    try {
      const next = await getStudioBatchStatus(id)
      if (!mountedRef.current) return
      setStatus(next)
    } catch (cause) {
      if (!mountedRef.current) return
      setStatusError(errorText(cause))
    } finally {
      statusBusyRef.current = false
      if (mountedRef.current) setStatusLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!open || !savedMutationId || status) return
    void loadStatus(savedMutationId)
  }, [open, savedMutationId, status, loadStatus])

  useEffect(() => {
    if (!open || !savedMutationId || !status || statusError) return undefined
    if (!status.rows.some((row) => row.status === 'pending' || row.status === 'in_progress')) return undefined
    const timer = setTimeout(() => { void loadStatus(savedMutationId) }, 2600)
    return () => clearTimeout(timer)
  }, [open, savedMutationId, status, statusError, loadStatus])

  function invalidate(): void {
    setPreview(null)
    setLocalErrors([])
    setError('')
    setConfirmBlocked(false)
    setConfirmNotice('')
    mutationRef.current = ''
  }

  function updateRow(rowId: string, patch: Partial<DraftRow>): void {
    setDrafts((previous) => updateDraftRow(previous, rowId, patch))
    invalidate()
  }

  function changeAction(rowId: string, actionId: string): void {
    setDrafts((previous) => changeDraftAction(previous, rowId, actionId))
    invalidate()
  }

  function addRow(): void {
    setDrafts((previous) => appendDraftRow(previous))
    invalidate()
  }

  function removeRow(rowId: string): void {
    setDrafts((previous) => removeDraftRow(previous, rowId))
    invalidate()
  }

  function applyTemplate(id: StudioBatchTemplateId): void {
    let raw: DraftRow[]
    try {
      raw = buildTemplateDrafts(id, {
        topic: templateTopic, draftText: templateDraftText, criteria: templateCriteria,
      })
    } catch (cause) {
      setError(errorText(cause))
      return
    }
    setDrafts(raw)
    setTemplateApplied(id)
    invalidate()
  }

  function toggleDependency(rowId: string, dep: string, checked: boolean): void {
    setDrafts((previous) => toggleDraftDependency(previous, rowId, dep, checked))
    invalidate()
  }

  function changeLeadChoice(next: 'current' | 'new'): void {
    setLeadChoice(next)
    invalidate()
  }

  async function runPreview(): Promise<void> {
    if (busy) return
    const built = buildRawRows(drafts)
    setLocalErrors(built.errors)
    setError('')
    setConfirmNotice('')
    setConfirmBlocked(false)
    mutationRef.current = ''
    if (built.errors.length) {
      setPreview(null)
      return
    }
    setBusy(true)
    setPreview(null)
    try {
      const data = await previewStudioBatch(built.rows, activeLeadSessionId)
      if (!mountedRef.current) return
      setPreview(data)
    } catch (cause) {
      if (!mountedRef.current) return
      setError(errorText(cause))
      if (cause instanceof BatchRequestError) setLocalErrors(cause.issues.map((issue) => issue.message))
    } finally {
      if (mountedRef.current) setBusy(false)
    }
  }

  async function runConfirm(): Promise<void> {
    if (busy || confirmBlocked || !preview?.valid || !preview.planDigest) return
    const built = buildRawRows(drafts)
    setLocalErrors(built.errors)
    if (built.errors.length) return
    const clientMutationId = mutationRef.current || `batch-${crypto.randomUUID()}`
    mutationRef.current = clientMutationId
    setBusy(true)
    setError('')
    setConfirmNotice('')
    try {
      const accepted = await confirmStudioBatch({
        rows: built.rows,
        ...(activeLeadSessionId ? { leadSessionId: activeLeadSessionId } : {}),
        clientMutationId,
        planDigest: preview.planDigest,
      })
      if (!mountedRef.current) return
      saveMutation(spaceId, clientMutationId)
      setSavedMutationId(clientMutationId)
      setStatus(null)
      setConfirmNotice(`已受理 ${accepted.rows.length} 行（回执 ${accepted.clientMutationId.slice(0, 8)}…，${accepted.status}）。受理不代表已完成。`)
      if (accepted.rootSessionId) onRootAccepted?.(accepted.rootSessionId)
      setBusy(false)
      void loadStatus(clientMutationId)
    } catch (cause) {
      if (!mountedRef.current) return
      const ambiguous = cause instanceof BatchRequestError
        && (cause.status === 0 || cause.status >= 500 || cause.code === 'BATCH_CONFIRM_AMBIGUOUS')
      if (ambiguous) {
        saveMutation(spaceId, clientMutationId)
        setSavedMutationId(clientMutationId)
        setStatus(null)
        setConfirmBlocked(true)
        setConfirmNotice(`确认回执不明：${errorText(cause)}（确认标识 ${clientMutationId.slice(0, 8)}…；不会自动重发，只读刷新官方任务板。）`)
        if (cause instanceof BatchRequestError && cause.rootSessionId) onRootAccepted?.(cause.rootSessionId)
        setBusy(false)
        void loadStatus(clientMutationId)
        return
      }
      setError(errorText(cause))
      if (cause instanceof BatchRequestError) {
        setLocalErrors(cause.issues.map((issue) => issue.message))
        if (cause.code === 'PLAN_DIGEST_MISMATCH' || cause.code === 'BATCH_PLAN_BLOCKED') setPreview(null)
      }
      setBusy(false)
    }
  }

  function refreshSavedStatus(): void {
    if (!savedMutationId) return
    setStatusError('')
    setStatus(null)
    void loadStatus(savedMutationId)
  }

  function startNewPlan(): void {
    saveMutation(spaceId, '')
    setSavedMutationId('')
    setStatus(null)
    setStatusError('')
    setConfirmNotice('')
    setConfirmBlocked(false)
    setAdoption({})
    setDrafts([freshDraft()])
    setTemplateTopic('')
    setTemplateDraftText('')
    setTemplateCriteria('')
    setTemplateApplied(null)
    setLeadChoice('new')
    setPreview(null)
    setLocalErrors([])
    setError('')
    mutationRef.current = ''
  }

  async function adoptRow(row: BatchStatusRow): Promise<void> {
    if (!row.candidate || !row.evidence || adoption[row.rowId]?.state === 'adopting') return
    setAdoption((previous) => ({ ...previous, [row.rowId]: { state: 'adopting', message: '正在写入目标页草稿与版本…' } }))
    try {
      if (!savedMutationId) throw Error('缺少批次回执标识')
      const result = await adoptStudioBatchCandidate(savedMutationId, row.rowId)
      if (!mountedRef.current) return
      const message = result.kind === 'version-only'
        ? `已记录版本 ${result.versionId ?? ''}（不覆盖原草稿）`
        : `已写入 ${pageName(row.pageId)} 草稿并保存版本 ${result.versionId ?? ''}（修订 ${result.revision}）`
      setAdoption((previous) => ({ ...previous, [row.rowId]: { state: 'ok', message } }))
      onAdopted?.(row.pageId, result)
    } catch (cause) {
      if (!mountedRef.current) return
      const message = cause instanceof BatchRequestError ? cause.message : errorText(cause)
      setAdoption((previous) => ({ ...previous, [row.rowId]: { state: 'error', message } }))
    }
  }

  const statusView = Boolean(savedMutationId)
  const canAdd = drafts.length < MAX_ROWS
  if (!open) return null

  return (
    <div style={OVERLAY} data-studio-batch-overlay="" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section style={CARD} role="dialog" aria-modal="true" aria-label="Studio 批量计划" data-studio-batch-dialog="">
        <header style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 17, fontWeight: 800 }}>
                <ShieldCheck size={18} /> Studio 批量计划
              </span>
              <span style={{ ...PILL, background: 'var(--s3-surface-2, var(--s3-surface))' }}>一批 = 一个官方主管根 + 一张官方共享任务板</span>
            </div>
            <p style={{ ...MUTED, margin: '5px 0 0' }}>
              多行只声明真实动作、补充要求、授权引用与依赖。先预览 Skill 版本、派生预设和缺口，再一次确认；单页单动作仍在页面内直接完成，不经过这里。
            </p>
          </div>
          <Pressable style={BTN} aria-label="关闭批量计划" data-batch-close="" onClick={onClose}><X size={14} /></Pressable>
        </header>

        {error ? <div role="alert" data-batch-error="" style={{ padding: '8px 10px', borderRadius: 10, border: '1px solid #f0bfb5', background: '#fff1ef', color: '#9c2f1c', fontSize: 12.5 }}>{error}</div> : null}
        {confirmNotice ? <div role="status" data-batch-notice="" style={{ padding: '8px 10px', borderRadius: 10, border: '1px solid #b9d6f0', background: '#eef7ff', color: '#174b75', fontSize: 12.5 }}>{confirmNotice}</div> : null}
        {localErrors.length ? (
          <ul role="alert" data-batch-local-errors="" style={{ margin: 0, padding: '8px 10px 8px 26px', borderRadius: 10, border: '1px solid #f0bfb5', background: '#fff1ef', color: '#9c2f1c', fontSize: 12.5 }}>
            {localErrors.map((message, index) => <li key={`${index}-${message}`}>{message}</li>)}
          </ul>
        ) : null}

        {statusView ? (
          <BatchStatusView
            status={status}
            statusLoading={statusLoading}
            statusError={statusError}
            savedMutationId={savedMutationId}
            adoption={adoption}
            runningSessionIds={runningSessionIds}
            onRefresh={refreshSavedStatus}
            onOpenRoot={(rootSessionId) => onOpenSession?.(rootSessionId)}
            onNewPlan={startNewPlan}
            onOpenSession={onOpenSession}
            onAdoptRow={(row) => void adoptRow(row)}
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} data-batch-editor="">
            <BatchTemplateSection
              templateTopic={templateTopic}
              templateDraftText={templateDraftText}
              templateCriteria={templateCriteria}
              templateApplied={templateApplied}
              busy={busy}
              onTopicChange={setTemplateTopic}
              onDraftTextChange={setTemplateDraftText}
              onCriteriaChange={setTemplateCriteria}
              onApply={applyTemplate}
            />

            <BatchLeadSection
              leadSessionId={leadSessionId}
              leadChoice={leadChoice}
              activeLeadSessionId={activeLeadSessionId}
              busy={busy}
              onChoiceChange={changeLeadChoice}
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {drafts.map((row, index) => (
                <BatchDraftRowCard
                  key={row.rowId}
                  row={row}
                  index={index}
                  rows={drafts}
                  metadata={previewMetadata(row, preview)}
                  busy={busy}
                  onUpdateRow={updateRow}
                  onChangeAction={changeAction}
                  onRemoveRow={removeRow}
                  onToggleDependency={toggleDependency}
                />
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <Pressable style={BTN} data-batch-add-row="" disabled={!canAdd || busy} onClick={addRow}>
                <Plus size={13} /> 添加一行（{drafts.length}/{MAX_ROWS}）
              </Pressable>
              <span style={MUTED}>单行动作仍请回到创作页直接执行；本面板只用于显式批量。</span>
            </div>

            {preview ? <BatchPreviewSection preview={preview} draftsLength={drafts.length} /> : null}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', padding: '4px 0 2px' }}>
              <Pressable style={BTN} data-batch-preview="" disabled={busy} onClick={() => void runPreview()}>
                {busy && !confirmBlocked ? <LoaderCircle size={13} /> : <ShieldCheck size={13} />} 预览 Skill / 预设 / 容量 / 缺口
              </Pressable>
              <Pressable style={{ ...PRIMARY, opacity: preview?.valid && !busy && !confirmBlocked ? 1 : 0.5 }} data-batch-confirm="" disabled={!preview?.valid || busy || confirmBlocked} onClick={() => void runConfirm()}>
                <Send size={13} /> 确认并创建共享任务板（一次）
              </Pressable>
              {confirmBlocked ? (
                <Pressable style={BTN} data-batch-refresh="" disabled={statusLoading} onClick={refreshSavedStatus}>
                  <RefreshCw size={13} /> 只读刷新回执，不重发
                </Pressable>
              ) : null}
              <span style={MUTED}>确认后系统只创建这一批对应的主管根/共享板与预派生成员；不自动采用，不覆盖人工稿。</span>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
