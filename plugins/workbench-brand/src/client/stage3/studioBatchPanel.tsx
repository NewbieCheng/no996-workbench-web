import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  AlertTriangle, Check, CheckCircle2, ExternalLink, LoaderCircle, Plus, RefreshCw,
  Send, ShieldCheck, Trash2, Users, X,
} from 'lucide-react'
import { STUDIO_ACTIONS, type StudioAIAction } from '../../../../../shared/studio-actions.ts'
import {
  STUDIO_BATCH_TEMPLATES,
  buildStudioBatchTemplate,
  type StudioBatchTemplateId,
} from '../../../../../shared/studio-batch-templates.ts'
import type { StudioBatchRowInput, StudioBatchReferenceInput } from '../../../../../shared/studio-batch.ts'
import { STUDIO_PAGES } from '../studios/pages.ts'
import {
  BatchRequestError,
  adoptStudioBatchCandidate,
  confirmStudioBatch,
  getStudioBatchStatus,
  previewStudioBatch,
  type BatchStatus,
  type BatchStatusRow,
} from './studioBatchApi.ts'

const AI_ACTIONS: readonly StudioAIAction[] = STUDIO_ACTIONS.filter(
  (action): action is StudioAIAction => action.kind === 'skill-ai',
)
const ACTION_BY_ID = new Map(AI_ACTIONS.map((action) => [action.actionId, action]))
const PAGE_LABEL = new Map(STUDIO_PAGES.map((page) => [page.pageId, page.label]))
const MAX_ROWS = 8

const OVERLAY: CSSProperties = {
  position: 'fixed', inset: 0, zIndex: 140, display: 'flex', alignItems: 'center', justifyContent: 'center',
  padding: '18px 14px', background: 'rgba(9, 9, 11, 0.46)', backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)',
}
const CARD: CSSProperties = {
  width: 'min(1080px, 100%)', maxHeight: '92vh', overflow: 'auto', boxSizing: 'border-box',
  background: 'var(--s3-surface)', color: 'var(--s3-ink)', border: '1px solid var(--s3-border)',
  borderRadius: 18, boxShadow: '0 24px 64px rgba(9, 9, 11, 0.28)', padding: 18,
  display: 'flex', flexDirection: 'column', gap: 12,
}
const BTN: CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 11px', borderRadius: 9,
  border: '1px solid var(--s3-border)', background: 'var(--s3-surface)', color: 'var(--s3-ink)',
  fontSize: 12.5, fontWeight: 600, cursor: 'pointer',
}
const PRIMARY: CSSProperties = {
  ...BTN, background: 'var(--s3-accent)', color: 'var(--s3-on-accent)', borderColor: 'var(--s3-accent)',
}
const INPUT: CSSProperties = {
  width: '100%', boxSizing: 'border-box', border: '1px solid var(--s3-border)', borderRadius: 9,
  background: 'var(--s3-surface)', color: 'var(--s3-ink)', padding: '7px 9px', fontSize: 12.5, lineHeight: 1.5,
}
const FIELD: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }
const PILL: CSSProperties = {
  display: 'inline-flex', alignItems: 'center', padding: '2px 8px', borderRadius: 999, fontSize: 11.5,
  fontWeight: 600, border: '1px solid var(--s3-border)', background: 'var(--s3-surface)', color: 'var(--s3-ink-2)',
}
const MUTED: CSSProperties = { color: 'var(--s3-ink-2)', fontSize: 12 }
const SECTION: CSSProperties = {
  border: '1px solid var(--s3-border)', borderRadius: 12, padding: 12, display: 'flex', flexDirection: 'column', gap: 10,
}

const FIELD_LABELS: Record<string, string> = {
  topic: '主题 / 需求', platform: '平台', goal: '目标', constraints: '限制条件', audience: '目标受众',
  tone: '语气强度（0–100）', count: '数量（3 / 5 / 8）', targetText: '原文 / 待审文本', targetItemId: '目标项 ID',
  productText: '产品资料', personaText: '人设资料', sellingPoints: '卖点', style: '风格', styleLabel: '风格标签',
  goalLabel: '目标标签', extra: '补充说明', productName: '产品名称', productType: '产品类型', specs: '规格',
  answers: '定位答案', profile: '人设资料', mode: '模式', modules: '模块', selectedPositioning: '已选定位',
  selectedPackaging: '已选包装', price: '价格', certificates: '资质', imageCount: '文字分段数',
  durationSec: '时长（秒）', durationLabel: '时长标签', structureId: '结构 ID', structureNames: '结构名称',
  customStructure: '自定义结构', intro: '开场', pain: '痛点', strength: '优势', strengthLabel: '优势标签',
  mustWords: '必须包含', bannedWords: '禁用词', refGood: '参考样例', refCompetitor: '竞品参考', offer: '优惠',
  personaOn: '启用人设', interactionNodes: '互动节点', products: '商品', currentSegments: '当前分段',
  targetName: '目标名称', targetPurpose: '目标用途', targetAction: '目标动作', targetVisual: '目标画面',
  modeLabel: '模式名称', contentMode: '内容形式', expressionStyle: '表达风格', length: '篇幅',
  voiceTone: '口吻', creativeRequirements: '创作要求', referenceText: '参考文本', autoTags: '自动标签',
  hardCheck: '严格核查', extraParams: '附加参数', articleTemplate: '文章模板', weekStart: '周起点',
  weekEnd: '周终点', activityName: '活动名称', businessPurpose: '业务目的', coreTasks: '核心任务',
  splitByDay: '按天拆分', perWeek: '每周数量', perDay: '每日分布', date: '日期', copyTopic: '文案主题',
  dayPlan: '当天计划', revision: '修订意见', selectedMaterials: '已选素材', keyword: '关键词', query: '查询词',
  activeSegment: '当前分段', segmentCount: '分段数量', criteria: '审核标准',
  rate: '语速', pitch: '音调', volume: '音量', instruction: '补充要求',
}

interface DraftRow {
  readonly rowId: string
  readonly actionId: string
  readonly fields: Record<string, string>
  readonly instruction: string
  readonly dependsOn: readonly string[]
  readonly refsText: string
  readonly targetProjectId: string
  readonly targetDeliverable: string
}

function initialFields(action: StudioAIAction): Record<string, string> {
  const fields: Record<string, string> = {}
  if (action.actionId === 'titles:generate' && action.inputs.includes('count')) fields.count = '3'
  return fields
}

function draftFromRaw(raw: StudioBatchRowInput, rowId = raw.rowId): DraftRow {
  return {
    rowId,
    actionId: raw.actionId,
    fields: { ...(raw.input ?? {}) },
    instruction: raw.instruction ?? '',
    dependsOn: [...(raw.dependsOn ?? [])],
    refsText: raw.references?.length ? JSON.stringify(raw.references, null, 2) : '',
    targetProjectId: raw.target?.projectId ?? '',
    targetDeliverable: raw.target?.deliverableRef ?? '',
  }
}

function freshDraft(actionId = 'copy:generate'): DraftRow {
  const action = ACTION_BY_ID.get(actionId)
  return {
    rowId: 'r1', actionId, fields: action ? initialFields(action) : {}, instruction: '',
    dependsOn: [], refsText: '', targetProjectId: '', targetDeliverable: '',
  }
}

function nextRowId(rows: readonly DraftRow[]): string {
  let n = 1
  while (rows.some((row) => row.rowId === `r${n}`)) n += 1
  return `r${n}`
}

function fieldLabel(key: string): string {
  return FIELD_LABELS[key] ?? key
}

function pageName(pageId: string): string {
  return PAGE_LABEL.get(pageId as any) ?? pageId
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function mutationKey(spaceId?: string | null): string {
  return `no996.studioBatch.lastMutation.v1:${spaceId || 'default'}`
}

function readSavedMutation(spaceId?: string | null): string {
  try {
    if (spaceId) {
      return localStorage.getItem(mutationKey(spaceId)) || localStorage.getItem(mutationKey(null)) || ''
    }
    return localStorage.getItem(mutationKey(null)) || ''
  } catch {
    return ''
  }
}

function saveMutation(spaceId: string | null | undefined, id: string): void {
  try {
    if (id) {
      localStorage.setItem(mutationKey(spaceId), id)
      if (spaceId) localStorage.removeItem(mutationKey(null))
    } else {
      localStorage.removeItem(mutationKey(spaceId))
      if (spaceId) localStorage.removeItem(mutationKey(null))
    }
  } catch { /* UI pointer only; Host ledger remains authoritative. */ }
}

interface DraftBuild {
  readonly rows: StudioBatchRowInput[]
  readonly errors: string[]
}

function buildRawRows(drafts: readonly DraftRow[]): DraftBuild {
  const errors: string[] = []
  const rows: StudioBatchRowInput[] = []
  for (const [index, draft] of drafts.entries()) {
    const action = ACTION_BY_ID.get(draft.actionId)
    if (!action) {
      errors.push(`第 ${index + 1} 行动作未注册`)
      continue
    }
    const input: Record<string, string> = {}
    for (const key of action.inputs) {
      const value = (draft.fields[key] ?? '').trim()
      if (value) input[key] = value
    }
    let references: StudioBatchReferenceInput[] | undefined
    if (draft.refsText.trim()) {
      try {
        const parsed: unknown = JSON.parse(draft.refsText)
        if (!Array.isArray(parsed)) throw Error('必须是 JSON 数组')
        references = parsed as StudioBatchReferenceInput[]
      } catch (error) {
        errors.push(`第 ${index + 1} 行引用无效：${errorText(error)}`)
        continue
      }
    }
    const dependsOn = draft.dependsOn.filter((dep) => drafts.some((row) => row.rowId === dep))
    const target = draft.targetProjectId.trim() || draft.targetDeliverable.trim()
      ? {
          pageId: action.pageId,
          ...(draft.targetProjectId.trim() ? { projectId: draft.targetProjectId.trim() } : {}),
          ...(draft.targetDeliverable.trim() ? { deliverableRef: draft.targetDeliverable.trim() } : {}),
        }
      : undefined
    rows.push({
      rowId: draft.rowId,
      actionId: draft.actionId,
      input,
      ...(draft.instruction.trim() ? { instruction: draft.instruction.trim() } : {}),
      ...(references?.length ? { references } : {}),
      ...(dependsOn.length ? { dependsOn } : {}),
      ...(target ? { target } : {}),
    })
  }
  return { rows, errors }
}

function previewMetadata(row: DraftRow, preview: { rows: readonly { rowId: string; valid: boolean; issues: readonly { message: string }[]; skill?: { name: string; version: string }; resolvedPresetId?: string; capability?: string }[] } | null) {
  return preview?.rows.find((item) => item.rowId === row.rowId)
}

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
    return () => { mountedRef.current = false }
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
    setDrafts((previous) => previous.map((row) => row.rowId === rowId ? { ...row, ...patch } : row))
    invalidate()
  }

  function changeAction(rowId: string, actionId: string): void {
    const action = ACTION_BY_ID.get(actionId)
    setDrafts((previous) => previous.map((row) => row.rowId === rowId
      ? { ...row, actionId, fields: action ? initialFields(action) : {} }
      : row))
    invalidate()
  }

  function addRow(): void {
    setDrafts((previous) => {
      if (previous.length >= MAX_ROWS) return previous
      const rowId = nextRowId(previous)
      const action = ACTION_BY_ID.get('copy:generate')!
      return [...previous, {
        rowId, actionId: 'copy:generate', fields: initialFields(action), instruction: '',
        dependsOn: [], refsText: '', targetProjectId: '', targetDeliverable: '',
      }]
    })
    invalidate()
  }

  function removeRow(rowId: string): void {
    setDrafts((previous) => previous.length <= 1 ? previous : previous
      .filter((row) => row.rowId !== rowId)
      .map((row) => ({ ...row, dependsOn: row.dependsOn.filter((dep) => dep !== rowId) })))
    invalidate()
  }

  function applyTemplate(id: StudioBatchTemplateId): void {
    let raw: StudioBatchRowInput[]
    try {
      raw = buildStudioBatchTemplate(id, {
        topic: templateTopic, draftText: templateDraftText, criteria: templateCriteria,
      })
    } catch (cause) {
      setError(errorText(cause))
      return
    }
    setDrafts(raw.map((row) => draftFromRaw(row)))
    setTemplateApplied(id)
    invalidate()
  }

  function toggleDependency(rowId: string, dep: string, checked: boolean): void {
    setDrafts((previous) => previous.map((row) => row.rowId !== rowId ? row : {
      ...row,
      dependsOn: checked ? [...new Set([...row.dependsOn, dep])] : row.dependsOn.filter((item) => item !== dep),
    }))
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
  const previewRows = preview?.rows ?? []
  const pendingCount = status?.rows.filter((row) => row.status === 'pending' || row.status === 'in_progress').length ?? 0
  const summaryTone = status?.receipt.status === 'ambiguous' ? '#9c2f1c' : 'var(--s3-ink)'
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
          <button type="button" style={BTN} aria-label="关闭批量计划" data-batch-close="" onClick={onClose}><X size={14} /></button>
        </header>

        {error ? <div role="alert" data-batch-error="" style={{ padding: '8px 10px', borderRadius: 10, border: '1px solid #f0bfb5', background: '#fff1ef', color: '#9c2f1c', fontSize: 12.5 }}>{error}</div> : null}
        {confirmNotice ? <div role="status" data-batch-notice="" style={{ padding: '8px 10px', borderRadius: 10, border: '1px solid #b9d6f0', background: '#eef7ff', color: '#174b75', fontSize: 12.5 }}>{confirmNotice}</div> : null}
        {localErrors.length ? (
          <ul role="alert" data-batch-local-errors="" style={{ margin: 0, padding: '8px 10px 8px 26px', borderRadius: 10, border: '1px solid #f0bfb5', background: '#fff1ef', color: '#9c2f1c', fontSize: 12.5 }}>
            {localErrors.map((message, index) => <li key={`${index}-${message}`}>{message}</li>)}
          </ul>
        ) : null}

        {statusView ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} data-batch-status-view="">
            <div style={{ ...SECTION, gap: 8 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <strong style={{ fontSize: 13.5 }}>
                  {status ? `批次 ${status.receipt.clientMutationId.slice(0, 8)}…` : `批次 ${savedMutationId.slice(0, 8)}…`}
                </strong>
                {status ? <span style={{ ...PILL, color: summaryTone, borderColor: summaryTone }}>{status.receipt.status === 'accepted' ? '已受理，读取官方进度' : status.receipt.status === 'ambiguous' ? '回执不明 · 不自动重发' : '登记中'}</span> : null}
                {status ? <span style={{ ...PILL }}>主管根 {status.root.sessionId.slice(0, 14)}…</span> : null}
                {status ? <span style={{ ...PILL }}>官方任务 {status.root.agentTeam.tasks.length} · 成员 {status.root.subagentCatalog.length}</span> : null}
                {pendingCount > 0 ? <span style={{ ...PILL, gap: 4 }}><LoaderCircle size={12} /> 待完成 {pendingCount}</span> : null}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button type="button" style={BTN} data-batch-refresh="" disabled={statusLoading} onClick={refreshSavedStatus}>
                  <RefreshCw size={13} /> {statusLoading ? '只读刷新中…' : '只读刷新官方任务板'}
                </button>
                {status ? (
                  <button type="button" style={BTN} data-batch-open-root="" onClick={() => onOpenSession?.(status.root.sessionId)}>
                    <ExternalLink size={13} /> 打开官方主管会话
                  </button>
                ) : null}
                <button type="button" style={BTN} data-batch-new="" onClick={startNewPlan}>
                  <Plus size={13} /> 新建另一批
                </button>
              </div>
              {statusError ? <div role="alert" data-batch-status-error="" style={{ padding: '7px 9px', borderRadius: 9, border: '1px solid #f0bfb5', background: '#fff1ef', color: '#9c2f1c', fontSize: 12.5 }}>读取官方任务板失败：{statusError}。请只读刷新，不会重新确认或派工。</div> : null}
            </div>

            {status ? (
              <>
                <section style={SECTION} data-batch-board="">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 700 }}><Users size={14} /> 官方共享任务板（只读投影）</div>
                  {status.root.agentTeam.tasks.length === 0 ? <div style={MUTED}>官方任务板尚未出现任务；若回执不明，请刷新官方会话核对，不会自动重试。</div> : null}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {status.root.agentTeam.tasks.map((task) => (
                      <div key={task.id} data-batch-task={task.id} data-batch-task-status={task.status} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', padding: '7px 9px', border: '1px solid var(--s3-border)', borderRadius: 9, fontSize: 12.5 }}>
                        <strong>{task.subject}</strong>
                        <span style={PILL}>{task.status}</span>
                        <span style={MUTED}>任务 {task.id}</span>
                        <span style={MUTED}>负责人 {task.ownerId ?? '待认领'}</span>
                        {task.blockedBy.length ? <span style={MUTED}>依赖 {task.blockedBy.join('、')}</span> : null}
                      </div>
                    ))}
                  </div>
                </section>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {status.rows.map((row) => {
                    const adoptState = adoption[row.rowId]
                    const isModelRunning = Boolean(row.memberId && runningSessionIds.includes(row.memberId))
                    const tone = row.status === 'candidate' ? '#14603f' : row.status === 'failed' ? '#9c2f1c' : isModelRunning ? '#c2410c' : '#8a5a00'
                    const background = row.status === 'candidate' ? '#e9f8f0' : row.status === 'failed' ? '#fff1ef' : isModelRunning ? '#ffedd5' : '#fff7e6'
                    const statusBadgeLabel = isModelRunning
                      ? '模型运行中'
                      : row.status === 'candidate'
                        ? '候选 · 已校验'
                        : row.status === 'failed'
                          ? '失败 · 未生成候选'
                          : row.runtimeState === 'task_active' || row.status === 'in_progress'
                            ? '任务进行中'
                            : '待办'
                    return (
                      <article key={row.rowId} data-batch-row-status={row.rowId} data-batch-row-state={row.status} data-batch-row-runtime={isModelRunning ? 'model_running' : (row.runtimeState ?? row.status)} style={{ border: '1px solid var(--s3-border)', borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 7 }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, alignItems: 'center' }}>
                          <strong style={{ fontSize: 13 }}>{row.label} <span style={MUTED}>（{row.rowId} · {row.actionId}）</span></strong>
                          <span style={{ ...PILL, color: tone, borderColor: tone, background }} data-batch-row-status-label="">
                            {statusBadgeLabel}
                          </span>
                          <span style={PILL}>Skill {row.skill.name} v{row.skill.version}</span>
                          <span style={PILL}>预设 {row.presetId}</span>
                          <span style={PILL}>目标页 {pageName(row.pageId)}</span>
                        </div>
                        <div style={{ ...MUTED, display: 'flex', flexWrap: 'wrap', gap: 9 }}>
                          <span>成员 {row.memberName ?? '—'} · {row.memberId ?? '尚未创建'}</span>
                          <span>任务 {row.taskId ?? '尚未创建'}{row.task ? ` · ${row.task.status}` : ''}</span>
                          {row.dependsOn.length ? <span>依赖 {row.dependsOn.join('、')}</span> : null}
                        </div>
                        {row.error ? (
                          <div role="alert" data-batch-row-error={row.rowId} style={{ padding: '7px 9px', borderRadius: 9, border: '1px solid #f0bfb5', background: '#fff1ef', color: '#9c2f1c', fontSize: 12.5 }}>
                            {row.error.message}（{row.error.code}）
                          </div>
                        ) : null}
                        {row.status !== 'candidate' && !row.error ? (
                          <div style={MUTED}>{row.task && row.task.status === 'completed' ? '官方任务已完成，等待子成员最终答复与证据校验。' : row.task && row.task.blockedBy?.length && row.task.status === 'pending' ? '等待上游任务通过官方交接解锁。' : '官方任务仍在执行；面板只读刷新，不会催促或重复派工。'}</div>
                        ) : null}
                        {row.candidate && row.evidence ? (
                          <>
                            <div data-batch-candidate={row.rowId} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              {row.candidate.items.map((item, index) => (
                                <pre key={index} style={{ margin: 0, padding: '8px 9px', borderRadius: 9, background: 'var(--s3-surface-2, #f7f8fa)', border: '1px solid var(--s3-border)', whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 12.5, fontFamily: 'inherit', lineHeight: 1.6 }} data-batch-candidate-item={index}>{item.text}</pre>
                              ))}
                              <details data-batch-evidence={row.rowId}>
                                <summary style={{ cursor: 'pointer', fontSize: 12.5, fontWeight: 600 }}>真实 Skill 调用与模型证据</summary>
                                <div style={{ ...MUTED, marginTop: 6, lineHeight: 1.7 }}>
                                  <div>Skill {row.evidence.skill.name}@{row.evidence.skill.version} · {row.evidence.skill.contentHash.slice(0, 12)}… · 预设 {row.evidence.presetId}</div>
                                  <div>模型 {row.evidence.model.provider}/{row.evidence.model.model} · 工具 {row.evidence.invocation.mode} · 来源 {row.evidence.invocation.sourceKind} · seq {row.evidence.invocation.seq}</div>
                                  <div>会话 {row.evidence.sessionId} · 任务 {row.evidence.taskId} · 成员 {row.evidence.memberId}</div>
                                  <div>输入摘要 {row.evidence.inputDigest.slice(0, 16)}… · 输出摘要 {row.evidence.outputDigest.slice(0, 16)}… · 校验 {row.evidence.validation} / {row.evidence.adoption}</div>
                                </div>
                              </details>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                                <button type="button" style={BTN} data-batch-open-member={row.memberId ?? ''} disabled={!row.memberId} onClick={() => onOpenSession?.(status.root.sessionId, row.memberId ?? undefined)}>
                                  <ExternalLink size={13} /> 打开成员会话
                                </button>
                                <button type="button" style={PRIMARY} data-batch-adopt={row.rowId} disabled={adoptState?.state === 'adopting' || adoptState?.state === 'ok'} onClick={() => void adoptRow(row)}>
                                  {adoptState?.state === 'adopting' ? <LoaderCircle size={13} /> : <Check size={13} />}
                                  {adoptState?.state === 'ok' ? '已采用' : `采用到${pageName(row.pageId)}`}
                                </button>
                                {adoptState?.message ? (
                                  <span role={adoptState.state === 'error' ? 'alert' : 'status'} data-batch-adoption={row.rowId} data-batch-adoption-state={adoptState.state} style={{ fontSize: 12, color: adoptState.state === 'error' ? '#9c2f1c' : '#14603f' }}>
                                    {adoptState.message}
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </>
                        ) : (
                          row.memberId ? (
                            <div>
                              <button type="button" style={BTN} data-batch-open-member={row.memberId} onClick={() => onOpenSession?.(status.root.sessionId, row.memberId ?? undefined)}>
                                <ExternalLink size={13} /> 打开成员会话
                              </button>
                            </div>
                          ) : null
                        )}
                      </article>
                    )
                  })}
                </div>
              </>
            ) : statusLoading ? (
              <div style={{ ...MUTED, display: 'flex', alignItems: 'center', gap: 6 }}><LoaderCircle size={14} /> 正在只读读取官方主管根、任务板与子成员证据…</div>
            ) : null}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} data-batch-editor="">
            <section style={SECTION} data-batch-templates="">
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                <strong style={{ fontSize: 12.5 }}>内置模板（只是多行起始计划，不是专属派工旁路）</strong>
                {templateApplied ? <span style={{ ...PILL }}>当前来自：{STUDIO_BATCH_TEMPLATES.find((item) => item.id === templateApplied)?.name}</span> : null}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
                <label style={FIELD}><span style={{ fontSize: 12, fontWeight: 600 }}>模板主题 / 需求</span>
                  <input style={INPUT} data-batch-template-topic="" value={templateTopic} onChange={(event) => setTemplateTopic(event.currentTarget.value)} placeholder="例如：雨天通勤杯收纳" />
                </label>
                <label style={FIELD}><span style={{ fontSize: 12, fontWeight: 600 }}>待审草稿（仅「策划与独立审核」需要）</span>
                  <textarea style={{ ...INPUT, minHeight: 38 }} rows={2} data-batch-template-draft="" value={templateDraftText} onChange={(event) => setTemplateDraftText(event.currentTarget.value)} placeholder="填写需要独立核对的文字，不填则预览会显示必填缺口" />
                </label>
                <label style={FIELD}><span style={{ fontSize: 12, fontWeight: 600 }}>审核标准（可选）</span>
                  <input style={INPUT} data-batch-template-criteria="" value={templateCriteria} onChange={(event) => setTemplateCriteria(event.currentTarget.value)} placeholder="表达清楚、不夸大功效" />
                </label>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {STUDIO_BATCH_TEMPLATES.map((template) => (
                  <button key={template.id} type="button" style={BTN} data-batch-template={template.id} title={template.description} disabled={busy} onClick={() => applyTemplate(template.id)}>
                    <ShieldCheck size={13} /> {template.name}（{template.rowCount} 行）
                  </button>
                ))}
              </div>
              <div style={MUTED}>模板只展开为真实动作行；例如「策划与独立审核」展开为切入点、大纲、审核三行并预置依赖，图片生成、上传和发布不会出现在可确认批次中。</div>
            </section>

            <section style={{ ...SECTION, gap: 8 }} data-batch-lead="">
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                <strong style={{ fontSize: 12.5 }}>主管根选择</strong>
                {leadSessionId ? (
                  <>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5 }}>
                      <input type="radio" name="batch-lead-choice" data-batch-lead-current="" checked={leadChoice === 'current'} disabled={busy} onChange={() => { setLeadChoice('current'); invalidate() }} />
                      使用当前主管根 <code>{leadSessionId.slice(0, 12)}…</code>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5 }}>
                      <input type="radio" name="batch-lead-choice" data-batch-lead-new="" checked={leadChoice === 'new'} disabled={busy} onChange={() => { setLeadChoice('new'); invalidate() }} />
                      新建空白主管根
                    </label>
                  </>
                ) : (
                  <span style={MUTED}>当前总控台尚未绑定主管根；确认时将新建一个空白官方主管根并开启团队。</span>
                )}
              </div>
              <div style={MUTED}>
                {activeLeadSessionId
                  ? '只在已开启团队且空白的主管根上受理；若已有消息、成员或任务会阻止确认，不会复用到其他批次。'
                  : '新建主管根会在确认时通过官方会话与原生团队服务创建；preview 不创建任何会话、任务或成员。'}
              </div>
            </section>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {drafts.map((row, index) => {
                const action = ACTION_BY_ID.get(row.actionId)
                const metadata = previewMetadata(row, preview)
                const required = action?.required ?? []
                const optional = action ? action.inputs.filter((key) => !required.includes(key)) : []
                const dependencies = drafts.filter((other) => other.rowId !== row.rowId)
                return (
                  <article key={row.rowId} data-batch-row={row.rowId} style={{ border: '1px solid var(--s3-border)', borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: 12.5 }}>第 {index + 1} 行</strong>
                      <span style={{ ...PILL }} data-batch-row-id="">{row.rowId}</span>
                      <label style={{ ...FIELD, flex: '1 1 260px' }}>
                        <span style={{ fontSize: 11.5, ...MUTED }}>真实动作（Skill 绑定）</span>
                        <select style={INPUT} data-batch-action={row.rowId} value={row.actionId} disabled={busy} onChange={(event) => changeAction(row.rowId, event.currentTarget.value)}>
                          {AI_ACTIONS.map((item) => (
                            <option key={item.actionId} value={item.actionId}>{pageName(item.pageId)} · {item.label}（{item.actionId}）</option>
                          ))}
                        </select>
                      </label>
                      <button type="button" style={{ ...BTN, color: drafts.length <= 1 ? 'var(--s3-ink-2)' : '#9c2f1c' }} data-batch-remove={row.rowId} disabled={drafts.length <= 1 || busy} onClick={() => removeRow(row.rowId)} title={drafts.length <= 1 ? '至少保留一行' : '删除此行'}>
                        <Trash2 size={13} /> 删除
                      </button>
                    </div>
                    <div style={{ ...MUTED, display: 'flex', flexWrap: 'wrap', gap: 7, alignItems: 'center' }}>
                      <span>目标页 {action ? pageName(action.pageId) : '—'}</span>
                      {action ? <span>目标页动作 {action.actionId}</span> : null}
                      {metadata ? (
                        <>
                          <span data-batch-row-route={row.rowId} data-batch-row-valid={metadata.valid ? 'true' : 'false'}>
                            Skill {metadata.skill?.name ?? '—'}@{metadata.skill?.version ?? '—'} · 预设 {metadata.resolvedPresetId ?? '未解析'}{metadata.capability ? ` · 能力 ${metadata.capability}` : ''}
                          </span>
                          <span style={{ ...PILL, color: metadata.valid ? '#14603f' : '#9c2f1c', borderColor: metadata.valid ? '#14603f' : '#9c2f1c' }}>{metadata.valid ? '预览通过' : '有缺口'}</span>
                        </>
                      ) : null}
                    </div>
                    {action ? (
                      <>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 8 }}>
                          {required.map((key) => {
                            const long = ['targetText', 'productText', 'personaText', 'materialText', 'selectedMaterials', 'profile', 'answers', 'referenceText', 'creativeRequirements'].includes(key)
                            const common = {
                              style: INPUT, 'data-batch-field': `${row.rowId}:${key}`,
                              value: row.fields[key] ?? '',
                              disabled: busy,
                              placeholder: `必填：${fieldLabel(key)}`,
                              onChange: (event: any) => updateRow(row.rowId, { fields: { ...row.fields, [key]: event.currentTarget.value } }),
                            }
                            return (
                              <label key={key} style={FIELD}>
                                <span style={{ fontSize: 11.5, fontWeight: 600 }}>{fieldLabel(key)} <span style={{ color: '#9c2f1c' }}>*</span></span>
                                {long
                                  ? <textarea {...common} rows={2} />
                                  : <input {...common} />}
                              </label>
                            )
                          })}
                        </div>
                        <details data-batch-more={row.rowId}>
                          <summary style={{ cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>更多设置（可选参数 {optional.length} · 补充要求 · 依赖 · 授权引用 · 目标）</summary>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                            {optional.length ? (
                              <details data-batch-optional-fields={row.rowId}>
                                <summary style={{ cursor: 'pointer', fontSize: 12, ...MUTED }}>可选动作参数（{optional.length}）</summary>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 8, marginTop: 7 }}>
                                  {optional.map((key) => (
                                    <label key={key} style={FIELD}>
                                      <span style={{ fontSize: 11.5, ...MUTED }}>{fieldLabel(key)}</span>
                                      <input style={INPUT} data-batch-field={`${row.rowId}:${key}`} value={row.fields[key] ?? ''} disabled={busy} onChange={(event) => updateRow(row.rowId, { fields: { ...row.fields, [key]: event.currentTarget.value } })} />
                                    </label>
                                  ))}
                                </div>
                              </details>
                            ) : null}
                            <label style={FIELD}>
                              <span style={{ fontSize: 11.5, fontWeight: 600 }}>补充要求（不替代动作参数，不包含引用正文；最多 2000 字）</span>
                              <textarea style={INPUT} rows={2} data-batch-instruction={row.rowId} value={row.instruction} disabled={busy} onChange={(event) => updateRow(row.rowId, { instruction: event.currentTarget.value })} placeholder="例如：重点说明杯盖拆洗步骤，不承诺未验证功效" />
                            </label>
                            <div style={FIELD}>
                              <span style={{ fontSize: 11.5, fontWeight: 600 }}>依赖行（必须完成后才能通过官方交接解锁本行）</span>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                                {dependencies.length === 0 ? <span style={MUTED}>当前没有其他行；添加更多行后可设置依赖。</span> : dependencies.map((other) => (
                                  <label key={other.rowId} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                                    <input type="checkbox" data-batch-depends={`${row.rowId}:${other.rowId}`} checked={row.dependsOn.includes(other.rowId)} disabled={busy} onChange={(event) => toggleDependency(row.rowId, other.rowId, event.currentTarget.checked)} />
                                    {other.rowId} · {ACTION_BY_ID.get(other.actionId)?.label ?? other.actionId}
                                  </label>
                                ))}
                              </div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
                              <label style={FIELD}>
                                <span style={{ fontSize: 11.5, fontWeight: 600 }}>目标项目 ID（可选）</span>
                                <input style={INPUT} data-batch-target-project={row.rowId} value={row.targetProjectId} disabled={busy} onChange={(event) => updateRow(row.rowId, { targetProjectId: event.currentTarget.value })} placeholder="留空则目标页使用默认项目" />
                              </label>
                              <label style={FIELD}>
                                <span style={{ fontSize: 11.5, fontWeight: 600 }}>目标交付引用（可选）</span>
                                <input style={INPUT} data-batch-target-ref={row.rowId} value={row.targetDeliverable} disabled={busy} onChange={(event) => updateRow(row.rowId, { targetDeliverable: event.currentTarget.value })} />
                              </label>
                            </div>
                            <label style={FIELD}>
                              <span style={{ fontSize: 11.5, fontWeight: 600 }}>授权引用 JSON（可选；仅产品/人设或已核验知识库资料）</span>
                              <textarea style={{ ...INPUT, fontFamily: 'ui-monospace, monospace', fontSize: 11.5 }} rows={2} data-batch-refs={row.rowId} value={row.refsText} disabled={busy} onChange={(event) => updateRow(row.rowId, { refsText: event.currentTarget.value })} placeholder='例如：[{"kind":"product","id":"p1","label":"通勤杯","version":"v1"}]；资料引用还须带 sourceRel、contentHash、content 且 id 必须为 knowledge:来源路径' />
                            </label>
                          </div>
                        </details>
                      </>
                    ) : null}
                    {metadata && !metadata.valid && metadata.issues.length ? (
                      <ul style={{ margin: 0, padding: '0 0 0 18px', color: '#9c2f1c', fontSize: 12 }}>
                        {metadata.issues.map((issue, issueIndex) => <li key={issueIndex}>{issue.message}</li>)}
                      </ul>
                    ) : null}
                  </article>
                )
              })}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <button type="button" style={BTN} data-batch-add-row="" disabled={!canAdd || busy} onClick={addRow}>
                <Plus size={13} /> 添加一行（{drafts.length}/{MAX_ROWS}）
              </button>
              <span style={MUTED}>单行动作仍请回到创作页直接执行；本面板只用于显式批量。</span>
            </div>

            {preview ? (
              <section style={{ ...SECTION, borderColor: preview.valid ? '#7ccca2' : '#f0bfb5' }} data-batch-preview-result="" data-batch-preview-valid={preview.valid ? 'true' : 'false'}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                  <strong style={{ fontSize: 12.5, color: preview.valid ? '#14603f' : '#9c2f1c' }}>
                    {preview.valid ? '预览通过：可以一次确认' : `预览有 ${preview.issues.length} 项缺口，暂不可确认`}
                  </strong>
                  <span style={{ ...PILL }}>合同 v{preview.contractVersion}</span>
                  {preview.planDigest ? <span style={{ ...PILL }} data-batch-plan-digest={preview.planDigest}>计划摘要 {preview.planDigest.slice(0, 12)}…</span> : null}
                  <span style={PILL}>主管根 {preview.lead.mode === 'existing' ? `现有 ${preview.lead.sessionId?.slice(0, 12) ?? ''}…` : '确认时新建官方空白根'}</span>
                  {preview.lead.capacity ? <span style={PILL}>成员容量 需要 {preview.lead.capacity.required ?? drafts.length} / 可用 {preview.lead.capacity.available ?? '待确认'}</span> : null}
                  {preview.lead.model ? <span style={PILL}>模型 {preview.lead.model.provider}/{preview.lead.model.model}</span> : null}
                </div>
                {preview.issues.length ? (
                  <ul style={{ margin: 0, padding: '0 0 0 18px', color: '#9c2f1c', fontSize: 12.5 }}>
                    {preview.issues.map((issue, index) => <li key={index}>{issue.rowId ? `[${issue.rowId}] ` : ''}{issue.message}（{issue.code}）</li>)}
                  </ul>
                ) : (
                  <div style={{ ...MUTED }}>预览不创建会话、任务或成员，也不调用模型。确认只在点击下方按钮后发生一次；受理回执不等于完成，结果需在官方任务板与校验证据出现后采用。</div>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 2 }}>
                  {preview.rows.map((row) => (
                    <div key={row.rowId} data-batch-preview-row={row.rowId} style={{ ...PILL, gap: 5, padding: '4px 8px', borderRadius: 8, fontWeight: 500 }}>
                      <span style={{ fontWeight: 700 }}>{row.rowId}</span>
                      <span>{row.skill?.name ?? row.actionId}@{row.skill?.version ?? '?'}</span>
                      <span>→ {row.resolvedPresetId ?? '未路由'}</span>
                      {row.valid ? <CheckCircle2 size={12} color="#14603f" /> : <AlertTriangle size={12} color="#9c2f1c" />}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', padding: '4px 0 2px' }}>
              <button type="button" style={BTN} data-batch-preview="" disabled={busy} onClick={() => void runPreview()}>
                {busy && !confirmBlocked ? <LoaderCircle size={13} /> : <ShieldCheck size={13} />} 预览 Skill / 预设 / 容量 / 缺口
              </button>
              <button type="button" style={{ ...PRIMARY, opacity: preview?.valid && !busy && !confirmBlocked ? 1 : 0.5 }} data-batch-confirm="" disabled={!preview?.valid || busy || confirmBlocked} onClick={() => void runConfirm()}>
                <Send size={13} /> 确认并创建共享任务板（一次）
              </button>
              {confirmBlocked ? (
                <button type="button" style={BTN} data-batch-refresh="" disabled={statusLoading} onClick={refreshSavedStatus}>
                  <RefreshCw size={13} /> 只读刷新回执，不重发
                </button>
              ) : null}
              <span style={MUTED}>确认后系统只创建这一批对应的主管根/共享板与预派生成员；不自动采用，不覆盖人工稿。</span>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
