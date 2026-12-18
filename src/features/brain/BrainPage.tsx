import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  Archive,
  Database,
  Eye,
  History,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react'
import { Button } from '@no996/ui/button'
import { openAssistant } from '@/features/ai-assistant'
import {
  BrainContextPreviewResultSchema,
  BrainDeleteConfirmResultSchema,
  BrainDeletePreviewSchema,
  BrainDocumentResultSchema,
  BrainEntityResultSchema,
  BrainHistorySchema,
  BrainProposalReviewResultSchema,
  BrainSaveResultSchema,
  BrainSearchResultSchema,
  BrainSnapshotSchema,
  BrainTemplateSaveResultSchema,
  type BrainBindings,
  type BrainContextPreviewRequest,
  type BrainContextPreviewResult,
  type BrainDeletePreview,
  type BrainDocument,
  type BrainEditablePatch,
  type BrainEntity,
  type BrainEntityRequest,
  type BrainEntityType,
  type BrainHistory,
  type BrainPrivacy,
  type BrainProposal,
  type BrainProposalReviewConflict,
  type BrainProposalReviewRequest,
  type BrainScope,
  type BrainSearchResult,
  type BrainSnapshot,
  type BrainTemplate,
  type BrainTemplateFieldKind,
} from '../../../shared/brain-contract.ts'
import { LocalApiError } from '../../services/local-workbench/errors.ts'
import { openSettingsGuide, useLocalAssistant } from '../ai-assistant/index.ts'
import {
  Alert,
  Badge,
  DomainDialog,
  DomainLoading,
  DomainPanel,
  DomainShell,
  DomainTabs,
  EmptyState,
  Field,
  formatLocalTime,
} from '../domain/DomainLayout.tsx'
import { SystemConnections } from '../system/SystemConnections.tsx'
import {
  ACTIVITY_KIND_LABELS,
  ATTRIBUTION_LABELS,
  AUTHORITY_LABELS,
  BRAIN_CHANNEL_OPTIONS,
  ENTITY_TYPE_LABELS,
  PRIVACY_LABELS,
  PROPOSAL_KIND_LABELS,
  PROPOSAL_SOURCE_LABELS,
  PROPOSAL_STATUS_LABELS,
  SCOPE_LABELS,
  TEMPLATE_FIELD_KIND_LABELS,
  buildDocumentSaveRequest,
  buildContextDraft,
  buildProposalOverrides,
  buildSearchRequest,
  buildTemplateSaveRequest,
  computeProposalChanges,
  documentFormFromDocument,
  documentStatusLabels,
  emptyDocumentForm,
  entityName,
  filterDocuments,
  formatDiffValue,
  formatHash,
  pendingProposals,
  proposalDiffFieldLabel,
  proposalTargetLabel,
  summarizeText,
  templateName,
  truncateText,
  validateDocumentForm,
  validateProposalEdit,
  validateTemplateForm,
  type DocumentFormState,
  type TemplateFieldDraft,
} from './brain-helpers.ts'
import './brain.css'

export interface BrainPageProps {
  initialTab?: 'memory' | 'connections'
  context?: 'memory' | 'knowledge' | 'projects'
}

type RightTab = 'detail' | 'entities' | 'preview' | 'library'
type EditorState = { mode: 'create' } | { mode: 'edit'; document: BrainDocument }
type StatusFilter = 'all' | 'active' | 'archived'

type SearchState =
  | { kind: 'idle' }
  | { kind: 'loading'; query: string }
  | { kind: 'results'; query: string; result: BrainSearchResult }
  | { kind: 'error'; query: string; message: string }

type PreviewState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'results'; result: BrainContextPreviewResult }
  | { kind: 'error'; message: string }

const MAIN_TABS: readonly { id: 'memory' | 'connections'; label: string }[] = [
  { id: 'memory', label: '记忆' },
  { id: 'connections', label: '插件与连接' },
]

const RIGHT_TABS: readonly { id: RightTab; label: string }[] = [
  { id: 'detail', label: '详情 / 审核' },
  { id: 'entities', label: '主体管理' },
  { id: 'preview', label: '场景预览' },
  { id: 'library', label: '模板与引擎' },
]

const MATCHED_IN_LABELS: Record<string, string> = {
  title: '标题',
  body: '正文',
  tags: '标签',
}

const STATUS_FILTERS: readonly { value: StatusFilter; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'active', label: '生效' },
  { value: 'archived', label: '已归档' },
]

function newRequestId(): string {
  const source = globalThis.crypto
  if (source && typeof source.randomUUID === 'function') return source.randomUUID()
  const bytes = new Uint8Array(16)
  if (source && typeof source.getRandomValues === 'function') source.getRandomValues(bytes)
  else for (let index = 0; index < 16; index += 1) bytes[index] = Math.floor(Math.random() * 256)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

function brainErrorText(error: unknown, fallback: string): string {
  if (error instanceof LocalApiError) return error.failure.message || fallback
  return fallback
}

function isConflictError(error: unknown): boolean {
  return (
    error instanceof LocalApiError &&
    (error.status === 409 || error.failure.code === 'REQUEST_CONFLICT')
  )
}

function describeBindings(bindings: BrainBindings, entities: readonly BrainEntity[]): string {
  const parts: string[] = []
  if (bindings.personaId) parts.push(`人设 ${entityName(entities, bindings.personaId)}`)
  if (bindings.productId) parts.push(`产品 ${entityName(entities, bindings.productId)}`)
  if (bindings.channel) parts.push(`渠道 ${bindings.channel}`)
  if (bindings.module) parts.push(`模块 ${bindings.module}`)
  if (bindings.ruleKey) parts.push(`规则 ${bindings.ruleKey}`)
  return parts.length > 0 ? parts.join(' · ') : '未绑定（不自动视为全局）'
}

function statusBadgeTone(label: string): 'ok' | 'muted' | 'warn' | 'accent' {
  if (label === '已归档') return 'muted'
  if (label === '已失效' || label === '待复核') return 'warn'
  return 'ok'
}

export default function BrainPage({ initialTab = 'memory', context = 'memory' }: BrainPageProps) {
  const { store } = useLocalAssistant()
  const client = store.getClient()

  const [tab, setTab] = useState<'memory' | 'connections'>(initialTab)
  const [snapshot, setSnapshot] = useState<BrainSnapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [viewMode, setViewMode] = useState<'documents' | 'pending'>('documents')
  const [projectFilter, setProjectFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [typeFilter, setTypeFilter] = useState('')
  const [templateFilter, setTemplateFilter] = useState('')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState<SearchState>({ kind: 'idle' })
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null)
  const [selectedProposalId, setSelectedProposalId] = useState<string | null>(null)
  const [rightTab, setRightTab] = useState<RightTab>(context === 'projects' ? 'entities' : 'detail')

  // 新建 / 编辑表单
  const [editor, setEditor] = useState<EditorState | null>(null)
  const [form, setForm] = useState<DocumentFormState>(() => emptyDocumentForm())
  const [editorError, setEditorError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // 详情动作
  const [detailError, setDetailError] = useState<string | null>(null)
  const [detailBusy, setDetailBusy] = useState<string | null>(null)

  // 历史版本
  const [historyDoc, setHistoryDoc] = useState<BrainDocument | null>(null)
  const [history, setHistory] = useState<BrainHistory | null>(null)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState<string | null>(null)
  const [historyBusy, setHistoryBusy] = useState(false)
  const [restoreTarget, setRestoreTarget] = useState<number | null>(null)

  // 永久删除
  const [deleteDoc, setDeleteDoc] = useState<BrainDocument | null>(null)
  const [deletePreview, setDeletePreview] = useState<BrainDeletePreview | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  // 提案审核
  const [proposalTitle, setProposalTitle] = useState('')
  const [proposalBody, setProposalBody] = useState('')
  const [proposalBusy, setProposalBusy] = useState(false)
  const [proposalError, setProposalError] = useState<string | null>(null)
  const [conflict, setConflict] = useState<BrainProposalReviewConflict | null>(null)
  const [overwriteAsk, setOverwriteAsk] = useState(false)

  // 主体管理
  const [entityTypeFilter, setEntityTypeFilter] = useState<'all' | BrainEntityType>('all')
  const [entityType, setEntityType] = useState<BrainEntityType>('project')
  const [entityNameInput, setEntityNameInput] = useState('')
  const [entityDescInput, setEntityDescInput] = useState('')
  const [entityBusy, setEntityBusy] = useState<string | null>(null)
  const [entityError, setEntityError] = useState<string | null>(null)
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null)

  // 场景预览
  const [previewProjectId, setPreviewProjectId] = useState('')
  const [previewPersonaId, setPreviewPersonaId] = useState('')
  const [previewProductId, setPreviewProductId] = useState('')
  const [previewChannel, setPreviewChannel] = useState('')
  const [previewPurpose, setPreviewPurpose] = useState('')
  const [preview, setPreview] = useState<PreviewState>({ kind: 'idle' })
  const [previewIncluded, setPreviewIncluded] = useState<Record<string, boolean>>({})

  // 自定义模板
  const [templateNameInput, setTemplateNameInput] = useState('')
  const [templateDescInput, setTemplateDescInput] = useState('')
  const [templateRows, setTemplateRows] = useState<TemplateFieldDraft[]>([
    { key: '', label: '', kind: 'text', required: false },
  ])
  const [templateBusy, setTemplateBusy] = useState(false)
  const [templateError, setTemplateError] = useState<string | null>(null)

  const loadSeq = useRef(0)
  const searchSeq = useRef(0)
  const searchAbortRef = useRef<AbortController | null>(null)
  const previewSeq = useRef(0)
  const previewAbortRef = useRef<AbortController | null>(null)
  const savingRef = useRef(false)
  const historySeq = useRef(0)
  const historyBusyRef = useRef(false)
  const deleteSeq = useRef(0)
  const deletingRef = useRef(false)

  /* ------------------------------ 派生数据 ------------------------------ */

  const templates = useMemo<readonly BrainTemplate[]>(() => snapshot?.templates ?? [], [snapshot])
  const documents = useMemo<readonly BrainDocument[]>(() => snapshot?.documents ?? [], [snapshot])
  const entities = useMemo<readonly BrainEntity[]>(() => snapshot?.entities ?? [], [snapshot])
  const projects = useMemo(() => entities.filter((entity) => entity.type === 'project'), [entities])
  const activeProjects = useMemo(() => projects.filter((entity) => entity.status === 'active'), [projects])
  const personas = useMemo(() => entities.filter((entity) => entity.type === 'persona'), [entities])
  const activePersonas = useMemo(() => personas.filter((entity) => entity.status === 'active'), [personas])
  const products = useMemo(() => entities.filter((entity) => entity.type === 'product'), [entities])
  const activeProducts = useMemo(() => products.filter((entity) => entity.status === 'active'), [products])
  const pendingList = useMemo(() => pendingProposals(snapshot?.proposals ?? []), [snapshot])

  const typeChoices = useMemo(() => {
    const set = new Set<string>()
    for (const doc of documents) set.add(doc.type)
    if (typeFilter) set.add(typeFilter)
    if (context === 'knowledge') set.add('knowledge')
    return Array.from(set).sort((a, b) => {
      if (a === 'knowledge') return -1
      if (b === 'knowledge') return 1
      return a.localeCompare(b)
    })
  }, [documents, typeFilter, context])

  const localFiltered = useMemo(
    () =>
      filterDocuments(documents, {
        projectId: projectFilter,
        status: statusFilter,
        type: typeFilter,
        templateKey: templateFilter,
        query,
      }),
    [documents, projectFilter, statusFilter, typeFilter, templateFilter, query],
  )

  const selectedDoc = selectedDocId
    ? documents.find((doc) => doc.id === selectedDocId) ?? null
    : null
  const selectedProposal = selectedProposalId
    ? pendingList.find((proposal) => proposal.id === selectedProposalId) ?? null
    : null
  const selectedTargetDoc =
    selectedProposal?.targetId
      ? documents.find((doc) => doc.id === selectedProposal.targetId) ?? null
      : null
  const historyCurrent = historyDoc
    ? documents.find((doc) => doc.id === historyDoc.id) ?? historyDoc
    : null
  const formProjectOptions = useMemo(() => {
    if (!form.projectId) return activeProjects
    if (activeProjects.some((project) => project.id === form.projectId)) return activeProjects
    const extra = projects.find((project) => project.id === form.projectId)
    return extra ? [...activeProjects, extra] : activeProjects
  }, [activeProjects, projects, form.projectId])

  /* ------------------------------ 读取快照 ------------------------------ */

  const applyDocument = useCallback((doc: BrainDocument) => {
    setSnapshot((prev) => {
      if (!prev) return prev
      const exists = prev.documents.some((item) => item.id === doc.id)
      return {
        ...prev,
        documents: exists
          ? prev.documents.map((item) => (item.id === doc.id ? doc : item))
          : [doc, ...prev.documents],
      }
    })
  }, [])

  const load = useCallback(async () => {
    const seq = ++loadSeq.current
    setLoading(true)
    setLoadError(null)
    try {
      const next = await client.postDomain('/brain/snapshot', {}, BrainSnapshotSchema)
      if (seq !== loadSeq.current) return
      setSnapshot(next)
    } catch (error) {
      if (seq !== loadSeq.current) return
      setLoadError(brainErrorText(error, '无法读取本地记忆库；请确认本机服务正在运行。'))
    } finally {
      if (seq === loadSeq.current) setLoading(false)
    }
  }, [client])

  useEffect(() => {
    void load()
    return () => {
      loadSeq.current += 1
    }
  }, [load])

  // 右栏“记住”等其它入口写入提案/记忆后派发该事件，这里重新读取真实快照。
  useEffect(() => {
    const handleBrainUpdated = () => {
      void load()
    }
    window.addEventListener('no996:brain-updated', handleBrainUpdated)
    return () => {
      window.removeEventListener('no996:brain-updated', handleBrainUpdated)
    }
  }, [load])

  /* ------------------------------ 搜索（防抖 + 中止 + 序号） ------------------------------ */

  const executeSearch = useCallback(
    async (rawQuery: string) => {
      const q = rawQuery.trim()
      const seq = ++searchSeq.current
      searchAbortRef.current?.abort()
      if (!q) {
        setSearch({ kind: 'idle' })
        return
      }
      const controller = new AbortController()
      searchAbortRef.current = controller
      setSearch({ kind: 'loading', query: q })
      try {
        const request = buildSearchRequest(q, {
          projectId: projectFilter,
          status: statusFilter,
          type: typeFilter,
          templateKey: templateFilter,
        })
        const result = await client.postDomain(
          '/brain/search',
          request,
          BrainSearchResultSchema,
          controller.signal,
        )
        if (seq !== searchSeq.current) return
        setSearch({ kind: 'results', query: q, result })
      } catch (error) {
        if (seq !== searchSeq.current) return
        setSearch({ kind: 'error', query: q, message: brainErrorText(error, '搜索失败，请稍后重试。') })
      }
    },
    [client, projectFilter, statusFilter, typeFilter, templateFilter],
  )

  useEffect(() => {
    const q = query.trim()
    if (!q) {
      searchSeq.current += 1
      searchAbortRef.current?.abort()
      setSearch({ kind: 'idle' })
      return
    }
    const handle = setTimeout(() => {
      void executeSearch(q)
    }, 300)
    return () => clearTimeout(handle)
  }, [query, projectFilter, statusFilter, typeFilter, templateFilter, executeSearch])

  useEffect(
    () => () => {
      searchAbortRef.current?.abort()
      previewAbortRef.current?.abort()
    },
    [],
  )

  /* ------------------------------ 提案编辑态重置 ------------------------------ */

  useEffect(() => {
    if (!selectedProposal) {
      setProposalTitle('')
      setProposalBody('')
      setConflict(null)
      setProposalError(null)
      setOverwriteAsk(false)
      return
    }
    setProposalTitle(selectedProposal.proposed.title)
    setProposalBody(selectedProposal.proposed.body)
    setConflict(null)
    setProposalError(null)
    setOverwriteAsk(false)
    // 只在切换提案时重置，避免快照刷新覆盖正在填写的标题/正文。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProposalId])

  /* ------------------------------ 列表 / 详情交互 ------------------------------ */

  const clearFilters = () => {
    setProjectFilter('')
    setStatusFilter('all')
    setTypeFilter('')
    setTemplateFilter('')
    setQuery('')
  }

  const showPending = () => {
    setViewMode('pending')
    setSelectedDocId(null)
    setRightTab('detail')
    setSelectedProposalId((prev) =>
      prev && pendingList.some((proposal) => proposal.id === prev) ? prev : pendingList[0]?.id ?? null,
    )
  }

  const showDocuments = () => {
    setViewMode('documents')
    setSelectedProposalId(null)
    setRightTab('detail')
  }

  const selectDocument = (doc: BrainDocument) => {
    setSelectedDocId(doc.id)
    setSelectedProposalId(null)
    setRightTab('detail')
    setDetailError(null)
    setViewMode('documents')
  }

  const selectProposal = (proposal: BrainProposal) => {
    setSelectedProposalId(proposal.id)
    setSelectedDocId(null)
    setRightTab('detail')
  }

  /* ------------------------------ 新建 / 编辑 ------------------------------ */

  const openCreate = () => {
    const isProjectScope = context === 'projects' && Boolean(projectFilter)
    setForm(
      emptyDocumentForm({
        templateKey: context === 'knowledge' ? 'knowledge' : 'blank',
        type: context === 'knowledge' ? 'knowledge' : 'blank',
        scope: isProjectScope ? 'project' : 'personal',
        projectId: isProjectScope ? projectFilter : '',
      }),
    )
    setEditorError(null)
    setEditor({ mode: 'create' })
    setTab('memory')
  }

  const openCreateWithTemplate = (template: BrainTemplate) => {
    const isProjectScope = context === 'projects' && Boolean(projectFilter)
    setForm(
      emptyDocumentForm({
        templateKey: template.key,
        type: template.key,
        scope: isProjectScope ? 'project' : 'personal',
        projectId: isProjectScope ? projectFilter : '',
      }),
    )
    setEditorError(null)
    setEditor({ mode: 'create' })
    setTab('memory')
  }

  const openEdit = (doc: BrainDocument) => {
    setForm(documentFormFromDocument(doc))
    setEditorError(null)
    setEditor({ mode: 'edit', document: doc })
  }

  const closeEditor = useCallback(() => {
    if (savingRef.current) return
    setEditor(null)
    setEditorError(null)
  }, [])

  const updateForm = (patch: Partial<DocumentFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }))
  }

  const handleTemplateChange = (templateKey: string) => {
    const template = templates.find((item) => item.key === templateKey)
    setForm((prev) => ({
      ...prev,
      templateKey,
      type: template ? template.key : prev.type,
    }))
  }

  const handleScopeChange = (scope: BrainScope) => {
    setForm((prev) => ({
      ...prev,
      scope,
      projectId: scope === 'project' ? prev.projectId : '',
    }))
  }

  const submitEditor = async () => {
    if (!editor || !snapshot || savingRef.current) return
    const validation = validateDocumentForm(form)
    if (validation) {
      setEditorError(validation)
      return
    }
    savingRef.current = true
    setSaving(true)
    setEditorError(null)
    try {
      const request = buildDocumentSaveRequest(
        form,
        editor.mode === 'create' ? { kind: 'create' } : { kind: 'edit', document: editor.document },
        snapshot.templates,
      )
      const result = await client.postDomain('/brain/document/save', request, BrainSaveResultSchema)
      applyDocument(result.document)
      setEditor(null)
      setSelectedProposalId(null)
      setSelectedDocId(result.document.id)
      setViewMode('documents')
      setRightTab('detail')
      setQuery('')
      setDetailError(null)
      setNotice(
        result.created
          ? `已新建记忆《${result.document.title}》 v${result.document.revision}`
          : `已保存《${result.document.title}》 v${result.document.revision}${result.changed ? '' : '（内容未变化）'}`,
      )
      void load()
    } catch (error) {
      setEditorError(
        isConflictError(error)
          ? '版本冲突（409）：该记忆已被更新。你的填写内容仍保留在表单中；请先刷新读取最新版本，再决定如何合并保存，系统不会自动覆盖。'
          : brainErrorText(error, '保存失败，请稍后重试；表单内容已保留。'),
      )
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  /* ------------------------------ 归档 / 历史 / 恢复 / 删除 ------------------------------ */

  const toggleArchive = async (doc: BrainDocument) => {
    if (detailBusy) return
    setDetailError(null)
    setDetailBusy('archive')
    try {
      const result = await client.postDomain(
        '/brain/archive',
        {
          id: doc.id,
          expectedRevision: doc.revision,
          expectedHash: doc.hash,
          archived: doc.status === 'active',
        },
        BrainDocumentResultSchema,
      )
      applyDocument(result.document)
      setNotice(
        result.document.status === 'archived'
          ? `已归档《${result.document.title}》 v${result.document.revision}（未删除，可在“已归档”查看或恢复）`
          : `已恢复《${result.document.title}》 v${result.document.revision}`,
      )
      void load()
    } catch (error) {
      setDetailError(
        isConflictError(error)
          ? '操作冲突（409）：该记忆已被更新。请刷新后重新操作；未覆盖任何内容。'
          : brainErrorText(error, '归档操作失败，请稍后重试。'),
      )
    } finally {
      setDetailBusy(null)
    }
  }

  const openHistory = async (doc: BrainDocument) => {
    setHistoryDoc(doc)
    setHistory(null)
    setHistoryError(null)
    setRestoreTarget(null)
    const seq = ++historySeq.current
    setHistoryLoading(true)
    try {
      const result = await client.postDomain('/brain/history', { id: doc.id }, BrainHistorySchema)
      if (seq !== historySeq.current) return
      setHistory(result)
    } catch (error) {
      if (seq !== historySeq.current) return
      setHistoryError(brainErrorText(error, '读取历史版本失败，请稍后重试。'))
    } finally {
      if (seq === historySeq.current) setHistoryLoading(false)
    }
  }

  const closeHistory = useCallback(() => {
    if (historyBusyRef.current) return
    historySeq.current += 1
    setHistoryDoc(null)
    setHistory(null)
    setHistoryError(null)
    setRestoreTarget(null)
    setHistoryLoading(false)
  }, [])

  const restoreRevision = async (targetRevision: number) => {
    if (!historyDoc || historyBusyRef.current) return
    const current = documents.find((doc) => doc.id === historyDoc.id) ?? historyDoc
    historyBusyRef.current = true
    setHistoryBusy(true)
    setHistoryError(null)
    try {
      const result = await client.postDomain(
        '/brain/restore',
        {
          id: current.id,
          targetRevision,
          expectedRevision: current.revision,
          expectedHash: current.hash,
        },
        BrainDocumentResultSchema,
      )
      applyDocument(result.document)
      setSelectedProposalId(null)
      setSelectedDocId(result.document.id)
      setViewMode('documents')
      setRightTab('detail')
      setNotice(
        `已把 v${targetRevision} 恢复为新版本 v${result.document.revision}（旧版本仍保留在历史中）`,
      )
      historyBusyRef.current = false
      setHistoryBusy(false)
      closeHistory()
      void load()
    } catch (error) {
      setHistoryError(
        isConflictError(error)
          ? '恢复冲突（409）：该记忆在查看历史期间已更新。未写入任何内容；请关闭后刷新再重试。'
          : brainErrorText(error, '恢复版本失败，请稍后重试。'),
      )
    } finally {
      historyBusyRef.current = false
      setHistoryBusy(false)
    }
  }

  const openDelete = async (doc: BrainDocument) => {
    setDeleteDoc(doc)
    setDeletePreview(null)
    setDeleteError(null)
    const seq = ++deleteSeq.current
    setDeleteLoading(true)
    try {
      const preview = await client.postDomain(
        '/brain/delete-preview',
        { id: doc.id, expectedRevision: doc.revision, expectedHash: doc.hash },
        BrainDeletePreviewSchema,
      )
      if (seq !== deleteSeq.current) return
      setDeletePreview(preview)
    } catch (error) {
      if (seq !== deleteSeq.current) return
      setDeleteError(
        isConflictError(error)
          ? '无法生成删除预览（409）：该记忆已被更新。请关闭后刷新，再重新打开删除预览。'
          : brainErrorText(error, '读取删除影响失败，未执行删除。'),
      )
    } finally {
      if (seq === deleteSeq.current) setDeleteLoading(false)
    }
  }

  const closeDelete = useCallback(() => {
    if (deletingRef.current) return
    deleteSeq.current += 1
    setDeleteDoc(null)
    setDeletePreview(null)
    setDeleteError(null)
    setDeleteLoading(false)
  }, [])

  const confirmDelete = async () => {
    if (!deleteDoc || !deletePreview || deletingRef.current) return
    const doc = deleteDoc
    deletingRef.current = true
    setDeleting(true)
    setDeleteError(null)
    try {
      const result = await client.postDomain(
        '/brain/delete-confirm',
        { id: doc.id, ticket: deletePreview.ticket },
        BrainDeleteConfirmResultSchema,
      )
      setSnapshot((prev) =>
        prev
          ? { ...prev, documents: prev.documents.filter((item) => item.id !== result.documentId) }
          : prev,
      )
      setSelectedDocId((prev) => (prev === result.documentId ? null : prev))
      setDeleteDoc(null)
      setDeletePreview(null)
      setNotice(`已永久删除《${doc.title}》（v${result.revision}），不可恢复。`)
      void load()
    } catch (error) {
      setDeleteError(
        isConflictError(error)
          ? '确认失败（409）：票据可能已过期或记忆已更新。请重新生成删除预览；未删除任何内容。'
          : brainErrorText(error, '永久删除失败，未删除任何内容。'),
      )
    } finally {
      deletingRef.current = false
      setDeleting(false)
    }
  }

  /* ------------------------------ 提案审核 ------------------------------ */

  const reviewProposal = async (
    decision: 'accept' | 'reject',
    options?: { resolution?: 'keep_both' | 'overwrite' },
  ) => {
    if (!selectedProposal || proposalBusy) return
    setOverwriteAsk(false)
    setProposalError(null)
    let overrides: BrainEditablePatch | undefined
    if (decision === 'accept') {
      const validation = validateProposalEdit(proposalTitle, proposalBody)
      if (validation) {
        setProposalError(validation)
        return
      }
      overrides = buildProposalOverrides(selectedProposal, proposalTitle, proposalBody)
    }
    setProposalBusy(true)
    try {
      const request: BrainProposalReviewRequest = {
        proposalId: selectedProposal.id,
        decision,
        requestId: newRequestId(),
      }
      if (overrides) request.overrides = overrides
      if (options?.resolution) request.resolution = options.resolution
      const result = await client.postDomain(
        '/brain/proposal/review',
        request,
        BrainProposalReviewResultSchema,
      )
      if (result.outcome === 'accepted') {
        setConflict(null)
        if (result.document) applyDocument(result.document)
        setSelectedProposalId(null)
        if (result.document) {
          setSelectedDocId(result.document.id)
          setViewMode('documents')
          setRightTab('detail')
          setNotice(
            `提案已接受，写入《${result.document.title}》 v${result.document.revision}${
              result.replacedRevision
                ? `（替换 v${result.replacedRevision}，旧版仍在历史中）`
                : ''
            }`,
          )
        } else {
          setNotice('提案已接受。')
        }
        void load()
      } else if (result.outcome === 'rejected') {
        setConflict(null)
        setSelectedProposalId(null)
        setNotice('提案已拒绝，未写入正式版本。')
        void load()
      } else {
        applyDocument(result.current)
        setConflict(result)
        void load()
      }
    } catch (error) {
      setProposalError(
        isConflictError(error)
          ? '审核冲突（409）：目标版本或提案状态已变化。请先查看最新版本再决定，未自动覆盖任何内容。'
          : brainErrorText(error, '审核提案失败，请稍后重试。'),
      )
    } finally {
      setProposalBusy(false)
    }
  }

  /* ------------------------------ 主体管理 ------------------------------ */

  const createEntity = async () => {
    if (entityBusy) return
    const name = entityNameInput.trim()
    if (!name) {
      setEntityError('请填写主体名称。')
      return
    }
    if (name.length > 80) {
      setEntityError('主体名称不能超过 80 个字符。')
      return
    }
    setEntityError(null)
    setEntityBusy('create')
    try {
      const request: BrainEntityRequest = {
        action: 'create',
        type: entityType,
        name,
        description: entityDescInput.trim(),
      }
      const result = await client.postDomain('/brain/entity', request, BrainEntityResultSchema)
      setSnapshot((prev) => (prev ? { ...prev, entities: result.entities } : prev))
      setEntityNameInput('')
      setEntityDescInput('')
      setNotice(`已创建${ENTITY_TYPE_LABELS[result.entity.type]}「${result.entity.name}」`)
      void load()
    } catch (error) {
      setEntityError(brainErrorText(error, '创建主体失败，请稍后重试。'))
    } finally {
      setEntityBusy(null)
    }
  }

  const saveRename = async (entity: BrainEntity) => {
    if (!renaming || entityBusy) return
    const name = renaming.name.trim()
    if (!name) {
      setEntityError('名称不能为空。')
      return
    }
    if (name.length > 80) {
      setEntityError('主体名称不能超过 80 个字符。')
      return
    }
    setEntityError(null)
    setEntityBusy(`rename:${entity.id}`)
    try {
      const request: BrainEntityRequest = {
        action: 'rename',
        id: entity.id,
        name,
        expectedRevision: entity.revision,
      }
      const result = await client.postDomain('/brain/entity', request, BrainEntityResultSchema)
      setSnapshot((prev) => (prev ? { ...prev, entities: result.entities } : prev))
      setRenaming(null)
      setNotice(`已改名为「${result.entity.name}」`)
      void load()
    } catch (error) {
      setEntityError(
        isConflictError(error)
          ? '改名冲突（409）：该主体已被更新，请刷新后重试。'
          : brainErrorText(error, '改名失败，请稍后重试。'),
      )
    } finally {
      setEntityBusy(null)
    }
  }

  const archiveEntity = async (entity: BrainEntity) => {
    if (entityBusy) return
    setEntityError(null)
    setEntityBusy(`archive:${entity.id}`)
    try {
      const request: BrainEntityRequest = {
        action: 'archive',
        id: entity.id,
        expectedRevision: entity.revision,
      }
      const result = await client.postDomain('/brain/entity', request, BrainEntityResultSchema)
      setSnapshot((prev) => (prev ? { ...prev, entities: result.entities } : prev))
      if (entity.type === 'project' && projectFilter === entity.id) setProjectFilter('')
      if (entity.type === 'project' && previewProjectId === entity.id) setPreviewProjectId('')
      if (entity.type === 'persona' && previewPersonaId === entity.id) setPreviewPersonaId('')
      if (entity.type === 'product' && previewProductId === entity.id) setPreviewProductId('')
      setNotice(`已归档${ENTITY_TYPE_LABELS[entity.type]}「${entity.name}」`)
      void load()
    } catch (error) {
      setEntityError(
        isConflictError(error)
          ? '归档冲突（409）：该主体已被更新，请刷新后重试。'
          : brainErrorText(error, '归档主体失败，请稍后重试。'),
      )
    } finally {
      setEntityBusy(null)
    }
  }

  /* ------------------------------ 场景预览 ------------------------------ */

  const runPreview = async () => {
    previewAbortRef.current?.abort()
    const seq = ++previewSeq.current
    if (previewPurpose.trim().length > 200) {
      setPreview({ kind: 'error', message: '用途说明不能超过 200 个字符。' })
      return
    }
    const controller = new AbortController()
    previewAbortRef.current = controller
    const request: BrainContextPreviewRequest = {}
    if (previewProjectId) request.projectId = previewProjectId
    if (previewPersonaId) request.personaId = previewPersonaId
    if (previewProductId) request.productId = previewProductId
    if (previewChannel) request.channel = previewChannel
    if (previewPurpose.trim()) request.purpose = previewPurpose.trim()
    setPreview({ kind: 'loading' })
    try {
      const result = await client.postDomain(
        '/brain/context-preview',
        request,
        BrainContextPreviewResultSchema,
        controller.signal,
      )
      if (seq !== previewSeq.current) return
      const included: Record<string, boolean> = {}
      for (const item of result.items) included[item.document.id] = true
      setPreviewIncluded(included)
      setPreview({ kind: 'results', result })
    } catch (error) {
      if (seq !== previewSeq.current) return
      setPreview({ kind: 'error', message: brainErrorText(error, '读取场景预览失败，请稍后重试。') })
    }
  }

  /** 把当前预览结果整理成右栏草稿；不发送、不调用模型、不改变库或授权。 */
  const handoffPreviewToAssistant = () => {
    if (preview.kind !== 'results') return
    const chosen = preview.result.items.filter((item) => previewIncluded[item.document.id] !== false)
    if (chosen.length === 0) {
      setNotice('没有勾选任何可用记忆，未带入右栏；不会退回使用其他项目或未授权资料。')
      return
    }
    const skippedByUser = preview.result.items.length - chosen.length
    const { text, truncated } = buildContextDraft(
      { ...preview.result, items: chosen },
      entities,
      { skippedByUser },
    )
    openAssistant({ draft: text })
    setNotice(
      truncated
        ? `已把 ${chosen.length}/${preview.result.items.length} 条可用记忆草稿带入右侧助手输入框（未发送）；草稿达到长度上限，部分正文已截断，请回记忆页核对完整内容后再手动补充请求并发送。`
        : `已把 ${chosen.length}/${preview.result.items.length} 条可用记忆草稿带入右侧助手输入框（未发送）；请核对引用范围，在末尾补充本次请求后手动发送。`,
    )
  }

  /* ------------------------------ 自定义模板 ------------------------------ */

  const updateTemplateRow = (index: number, patch: Partial<TemplateFieldDraft>) => {
    setTemplateRows((rows) => rows.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)))
  }

  const removeTemplateRow = (index: number) => {
    setTemplateRows((rows) => (rows.length <= 1 ? rows : rows.filter((_, rowIndex) => rowIndex !== index)))
  }

  const saveTemplate = async () => {
    if (templateBusy) return
    const validation = validateTemplateForm(templateNameInput, templateDescInput, templateRows)
    if (validation) {
      setTemplateError(validation)
      return
    }
    setTemplateError(null)
    setTemplateBusy(true)
    try {
      const request = buildTemplateSaveRequest(templateNameInput, templateDescInput, templateRows)
      const result = await client.postDomain(
        '/brain/template/save',
        request,
        BrainTemplateSaveResultSchema,
      )
      setSnapshot((prev) => (prev ? { ...prev, templates: result.templates } : prev))
      setTemplateNameInput('')
      setTemplateDescInput('')
      setTemplateRows([{ key: '', label: '', kind: 'text', required: false }])
      setNotice(`已保存自定义模板「${result.template.name}」（${result.template.key}）`)
      void load()
    } catch (error) {
      setTemplateError(brainErrorText(error, '保存模板失败，请稍后重试。'))
    } finally {
      setTemplateBusy(false)
    }
  }

  /* ------------------------------ 搜索展示派生 ------------------------------ */

  const trimmedQuery = query.trim()
  const searchActive = trimmedQuery.length > 0
  const searchResultActive =
    searchActive && search.kind === 'results' && search.query === trimmedQuery
  const searchErrorActive =
    searchActive && search.kind === 'error' && search.query === trimmedQuery
  const searchLoadingActive = searchActive && !searchResultActive && !searchErrorActive

  const searchSnippetById = new Map<string, { snippet: string; matchedIn: string[] }>()
  let searchDocs: BrainDocument[] = []
  if (searchResultActive && search.kind === 'results') {
    searchDocs = search.result.items.map((item) => item.document)
    for (const item of search.result.items) {
      searchSnippetById.set(item.document.id, { snippet: item.snippet, matchedIn: item.matchedIn })
    }
  }
  const visibleDocs = searchActive ? searchDocs : localFiltered

  /* ------------------------------ 页面文案 ------------------------------ */

  const heroTitle =
    context === 'knowledge'
      ? '知识库 · 真实资料'
      : context === 'projects'
        ? '我的项目 · 真实资料'
        : '我的记忆'

  const heroDescription =
    context === 'knowledge'
      ? '本地离线可用；这里直接读取 MyBrain 中已保存的知识资料，新建优先使用 knowledge 模板与类型。手工确认才写正式版本，自动学习未接入。'
      : context === 'projects'
        ? '本地离线可用；项目、文档与待确认提案均来自 MyBrain 真实库。手工确认才写正式版本，自动学习未接入。'
        : '本地离线可用；手工确认才写正式版本，自动学习未接入。'

  let listMeta = ''
  if (viewMode === 'pending') {
    listMeta = `真实待审核 ${pendingList.length} 条 · 按创建时间倒序`
  } else if (searchActive) {
    listMeta = searchErrorActive
      ? '搜索失败'
      : searchResultActive && search.kind === 'results'
        ? `真实搜索结果 ${search.result.total} 条${
            search.result.hasMore ? `（仅显示前 ${search.result.items.length} 条）` : ''
          }`
        : '正在搜索真实记忆库…'
  } else {
    listMeta = `当前筛选 ${localFiltered.length} 条 · 来自真实快照`
  }

  /* ------------------------------ 右侧内容 ------------------------------ */

  let rightTitle = '记忆详情'
  let rightMeta = '当前版本与绑定来自 MyBrain 真实快照'
  let rightContent: ReactNode = null

  if (rightTab === 'detail') {
    if (selectedProposal) {
      rightTitle = '提案审核'
      rightMeta = '接受后才会写入正式版本；冲突时不会自动覆盖'
      const changes = computeProposalChanges(selectedProposal, selectedTargetDoc)
      const overrides = buildProposalOverrides(selectedProposal, proposalTitle, proposalBody)
      const modified = overrides !== undefined
      rightContent = (
        <div className="brain-stack">
          <div className="brain-proposal-head">
            <Badge tone={selectedProposal.kind === 'new' ? 'accent' : 'warn'}>
              {PROPOSAL_KIND_LABELS[selectedProposal.kind]}
            </Badge>
            <Badge tone="warn">{PROPOSAL_STATUS_LABELS[selectedProposal.status]}</Badge>
            <Badge>{PROPOSAL_SOURCE_LABELS[selectedProposal.sourceKind]}</Badge>
            <span className="domain-muted domain-small">
              目标 {proposalTargetLabel(selectedProposal)} · 创建 {formatLocalTime(selectedProposal.createdAt)}
            </span>
          </div>

          <section className="brain-section">
            <h3 className="brain-h3">依据与来源原话</h3>
            <p className="domain-muted domain-small">
              理由：{selectedProposal.rationale || '（未提供理由）'}
            </p>
            <pre className="domain-prose brain-quote">
              {selectedProposal.sourceText || '（未提供来源原话）'}
            </pre>
          </section>

          <section className="brain-section">
            <h3 className="brain-h3">目标当前版本</h3>
            {selectedTargetDoc ? (
              <div className="brain-target">
                <p className="brain-target__title">
                  {selectedTargetDoc.title}{' '}
                  <span className="domain-mono domain-muted">v{selectedTargetDoc.revision}</span>
                </p>
                <pre className="domain-prose brain-quote">
                  {truncateText(selectedTargetDoc.body, 1200) || '（正文为空）'}
                </pre>
              </div>
            ) : selectedProposal.targetId ? (
              <Alert tone="warn">
                目标记忆 {selectedProposal.targetId} 当前不在快照里（可能已被永久删除或尚未读取到）。
              </Alert>
            ) : (
              <p className="domain-muted domain-small">
                这是一个新建提案，没有可对比的旧版本；接受后会创建新记忆。
              </p>
            )}
          </section>

          <section className="brain-section">
            <h3 className="brain-h3">字段差异（旧 → 新）</h3>
            {changes.length === 0 ? (
              <p className="domain-muted domain-small">
                {selectedTargetDoc
                  ? '提案字段与目标当前版本一致，没有字段级差异；请核对下方提案完整字段。'
                  : '服务端未提供字段差异；请核对下方提案完整字段。'}
              </p>
            ) : (
              <div className="brain-diff-list">
                {changes.map((change) => (
                  <div key={change.field} className="brain-diff">
                    <p className="brain-diff__field">
                      {proposalDiffFieldLabel(change.field)}{' '}
                      <span className="domain-mono domain-muted">{change.field}</span>
                    </p>
                    <div className="brain-diff__cols">
                      <div>
                        <p className="domain-muted domain-small">当前 / 旧值</p>
                        <pre className="brain-diff__value">{formatDiffValue(change.before)}</pre>
                      </div>
                      <div>
                        <p className="domain-muted domain-small">提案 / 新值</p>
                        <pre className="brain-diff__value">{formatDiffValue(change.after)}</pre>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="brain-section">
            <h3 className="brain-h3">提案完整字段</h3>
            <dl className="brain-kv">
              <div>
                <dt>标题</dt>
                <dd>{selectedProposal.proposed.title}</dd>
              </div>
              <div>
                <dt>类型 / 模板</dt>
                <dd>
                  {selectedProposal.proposed.type} · {templateName(templates, selectedProposal.proposed.templateKey)}
                  （{selectedProposal.proposed.templateKey}）
                </dd>
              </div>
              <div>
                <dt>范围 / 项目</dt>
                <dd>
                  {SCOPE_LABELS[selectedProposal.proposed.scope]}
                  {selectedProposal.proposed.projectId
                    ? ` · ${entityName(entities, selectedProposal.proposed.projectId)}`
                    : ''}
                </dd>
              </div>
              <div>
                <dt>绑定</dt>
                <dd>{describeBindings(selectedProposal.proposed.bindings, entities)}</dd>
              </div>
              <div>
                <dt>隐私 / 标签</dt>
                <dd>
                  {PRIVACY_LABELS[selectedProposal.proposed.privacy]} ·{' '}
                  {selectedProposal.proposed.tags.length > 0
                    ? selectedProposal.proposed.tags.join('、')
                    : '无标签'}
                </dd>
              </div>
            </dl>
            <pre className="domain-prose brain-quote">
              {truncateText(selectedProposal.proposed.body, 1600) || '（正文为空）'}
            </pre>
          </section>

          <section className="brain-section brain-edit-block">
            <h3 className="brain-h3">修改后接受（仅标题 / 正文可覆盖）</h3>
            <Field label="标题（预填提案值，可修改）">
              <input
                className="domain-input"
                value={proposalTitle}
                onChange={(event) => setProposalTitle(event.target.value)}
                maxLength={200}
                aria-label="提案标题（可修改后接受）"
              />
            </Field>
            <Field label="正文（预填提案值，可修改）">
              <textarea
                className="domain-textarea brain-textarea--body"
                value={proposalBody}
                onChange={(event) => setProposalBody(event.target.value)}
                rows={10}
                aria-label="提案正文（可修改后接受）"
              />
            </Field>
            <p className="domain-muted domain-small">
              {modified
                ? '已修改标题或正文；点击“修改后接受”时只把改动的 title/body 作为 overrides 提交。'
                : '未修改时点击“接受提案”即按提案原文写入。'}
            </p>
          </section>

          {proposalError ? <Alert tone="danger">{proposalError}</Alert> : null}

          {conflict ? (
            <div className="brain-stack">
              <Alert tone="warn">
                冲突：目标记忆在审核期间已更新为 v{conflict.current.revision}（
                {formatLocalTime(conflict.current.updatedAt)}）。系统没有自动覆盖，请明确选择处理方式。
              </Alert>
              <div className="brain-actions">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void reviewProposal('accept', { resolution: 'keep_both' })}
                  disabled={proposalBusy}
                >
                  保留双方（另存新记忆）
                </Button>
                {!overwriteAsk ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => setOverwriteAsk(true)}
                    disabled={proposalBusy}
                  >
                    覆盖当前目标…
                  </Button>
                ) : (
                  <div className="brain-confirm" role="group" aria-label="确认覆盖当前目标">
                    <Alert tone="danger">
                      确认用本提案覆盖当前 v{conflict.current.revision}？旧版本仍保留在历史里，可再恢复；
                      但不会自动合并对方的修改。
                    </Alert>
                    <div className="brain-actions">
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        onClick={() => void reviewProposal('accept', { resolution: 'overwrite' })}
                        disabled={proposalBusy}
                      >
                        {proposalBusy ? '正在提交…' : `确认覆盖 v${conflict.current.revision}`}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setOverwriteAsk(false)}
                        disabled={proposalBusy}
                      >
                        取消
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : null}

          <div className="brain-actions brain-actions--footer">
            <Button
              type="button"
              size="sm"
              onClick={() => void reviewProposal('accept')}
              disabled={proposalBusy}
            >
              {proposalBusy ? '正在提交…' : modified ? '修改后接受' : '接受提案'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void reviewProposal('reject')}
              disabled={proposalBusy}
            >
              拒绝提案
            </Button>
            <span className="domain-muted domain-small">
              拒绝不会写入正式版本；接受会新增修订，不改写旧版本。
            </span>
          </div>
        </div>
      )
    } else if (selectedDoc) {
      rightTitle = '记忆详情'
      rightMeta = `${selectedDoc.id}@v${selectedDoc.revision} · 快照真实数据`
      rightContent = (
        <div className="brain-stack">
          <div className="brain-detail-head">
            <h3 className="brain-detail-title">{selectedDoc.title}</h3>
            <div className="domain-pill-row">
              {documentStatusLabels(selectedDoc).map((label) => (
                <Badge key={label} tone={statusBadgeTone(label)}>
                  {label}
                </Badge>
              ))}
              <Badge tone="accent">{templateName(templates, selectedDoc.templateKey)}</Badge>
              <Badge>{selectedDoc.type}</Badge>
              <Badge tone="muted">v{selectedDoc.revision}</Badge>
            </div>
          </div>
          <pre className="domain-prose brain-body">{selectedDoc.body || '（正文为空）'}</pre>
          {detailError ? <Alert tone="danger">{detailError}</Alert> : null}
          <div className="brain-actions">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => openEdit(selectedDoc)}
              aria-label={`编辑《${selectedDoc.title}》`}
            >
              <Pencil size={14} aria-hidden="true" />
              编辑
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void toggleArchive(selectedDoc)}
              disabled={detailBusy !== null}
              aria-label={selectedDoc.status === 'active' ? '归档这条记忆' : '恢复这条记忆'}
            >
              <Archive size={14} aria-hidden="true" />
              {detailBusy === 'archive' ? '处理中…' : selectedDoc.status === 'active' ? '归档' : '恢复'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void openHistory(selectedDoc)}
              aria-label={`查看《${selectedDoc.title}》的历史版本`}
            >
              <History size={14} aria-hidden="true" />
              历史
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={() => void openDelete(selectedDoc)}
              aria-label={`永久删除《${selectedDoc.title}》`}
            >
              <Trash2 size={14} aria-hidden="true" />
              永久删除
            </Button>
          </div>
          <dl className="brain-kv">
            <div>
              <dt>标识</dt>
              <dd className="domain-mono">
                {selectedDoc.id}@{selectedDoc.revision}
              </dd>
            </div>
            <div>
              <dt>内容哈希</dt>
              <dd className="domain-mono" title={selectedDoc.hash}>
                {formatHash(selectedDoc.hash)}
              </dd>
            </div>
            <div>
              <dt>模板</dt>
              <dd>
                {templateName(templates, selectedDoc.templateKey)}（{selectedDoc.templateKey} · v
                {selectedDoc.templateVersion}）
              </dd>
            </div>
            <div>
              <dt>范围</dt>
              <dd>
                {SCOPE_LABELS[selectedDoc.scope]}
                {selectedDoc.projectId
                  ? ` · ${entityName(entities, selectedDoc.projectId)}（${selectedDoc.projectId}）`
                  : ''}
              </dd>
            </div>
            <div>
              <dt>绑定</dt>
              <dd>{describeBindings(selectedDoc.bindings, entities)}</dd>
            </div>
            <div>
              <dt>权限 / 来源</dt>
              <dd>
                {AUTHORITY_LABELS[selectedDoc.authority]} · 归属 {ATTRIBUTION_LABELS[selectedDoc.attribution]} ·
                隐私 {PRIVACY_LABELS[selectedDoc.privacy]} · 置信 {selectedDoc.confidence}
              </dd>
            </div>
            <div>
              <dt>标签</dt>
              <dd>
                {selectedDoc.tags.length > 0 ? (
                  <span className="domain-pill-row">
                    {selectedDoc.tags.map((tag) => (
                      <Badge key={tag}>{tag}</Badge>
                    ))}
                  </span>
                ) : (
                  '无标签'
                )}
              </dd>
            </div>
            <div>
              <dt>时间</dt>
              <dd>
                创建 {formatLocalTime(selectedDoc.createdAt)} · 更新 {formatLocalTime(selectedDoc.updatedAt)}
              </dd>
            </div>
            <div>
              <dt>生效期</dt>
              <dd>
                自 {formatLocalTime(selectedDoc.validFrom)} 起
                {selectedDoc.validTo ? `，至 ${formatLocalTime(selectedDoc.validTo)}` : '，未设失效时间'}
              </dd>
            </div>
            <div>
              <dt>版本说明</dt>
              <dd>
                {selectedDoc.revisionNote || '（无版本说明）'}
                {selectedDoc.restoredFrom ? ` · 恢复自 v${selectedDoc.restoredFrom}` : ''}
              </dd>
            </div>
          </dl>
        </div>
      )
    } else {
      rightTitle = '记忆详情'
      rightMeta = '选择列表中的记忆，或到“待确认”处理提案'
      rightContent = (
        <EmptyState
          icon={<Database size={18} />}
          title="还没有选中记忆"
          description="从中间列表选择一条真实记忆查看正文、版本与绑定；待确认提案在“待确认”里审核，接受后才会写入正式版本。"
        />
      )
    }
  } else if (rightTab === 'entities') {
    rightTitle = '主体管理'
    rightMeta = '项目 / 人设 / 产品登记；选择项目只影响列表与预览过滤，不改库授权'
    const visibleEntities = entities.filter(
      (entity) => entityTypeFilter === 'all' || entity.type === entityTypeFilter,
    )
    rightContent = (
      <div className="brain-stack">
        <div className="brain-entity-tabs" role="group" aria-label="按主体类型筛选">
          {(['all', 'project', 'persona', 'product'] as const).map((value) => (
            <button
              key={value}
              type="button"
              className={`brain-chip${entityTypeFilter === value ? ' brain-chip--active' : ''}`}
              aria-pressed={entityTypeFilter === value}
              onClick={() => setEntityTypeFilter(value)}
            >
              {value === 'all' ? '全部' : ENTITY_TYPE_LABELS[value]}
            </button>
          ))}
        </div>
        {entityError ? <Alert tone="danger">{entityError}</Alert> : null}
        <form
          className="brain-entity-create brain-stack"
          onSubmit={(event) => {
            event.preventDefault()
            void createEntity()
          }}
        >
          <h3 className="brain-h3">新建主体</h3>
          <div className="brain-form-grid">
            <Field label="主体类型">
              <select
                className="domain-select"
                value={entityType}
                onChange={(event) => setEntityType(event.target.value as BrainEntityType)}
                aria-label="新建主体类型"
              >
                {(Object.keys(ENTITY_TYPE_LABELS) as BrainEntityType[]).map((type) => (
                  <option key={type} value={type}>
                    {ENTITY_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="名称（必填，≤80 字符）">
              <input
                className="domain-input"
                value={entityNameInput}
                onChange={(event) => setEntityNameInput(event.target.value)}
                maxLength={80}
                placeholder="如：四海 / AI超级助理 / 朋友圈上新"
                aria-label="主体名称"
              />
            </Field>
          </div>
          <Field label="说明（可选，≤240 字符）">
            <input
              className="domain-input"
              value={entityDescInput}
              onChange={(event) => setEntityDescInput(event.target.value)}
              maxLength={240}
              placeholder="仅用于区分主体，不会写入任何授权"
              aria-label="主体说明"
            />
          </Field>
          <div className="brain-actions">
            <Button type="submit" size="sm" disabled={entityBusy !== null}>
              {entityBusy === 'create' ? '创建中…' : '创建主体'}
            </Button>
            <span className="domain-muted domain-small">主体登记不授予或扩大任何读取权限。</span>
          </div>
        </form>
        <div className="brain-entity-list">
          {visibleEntities.length === 0 ? (
            <p className="domain-muted domain-small">
              还没有此类真实主体；先创建一个再用于绑定、筛选或场景预览。
            </p>
          ) : (
            visibleEntities.map((entity) => (
              <div key={entity.id} className="brain-entity">
                <div className="brain-entity__head">
                  <span className="brain-entity__name">{entity.name}</span>
                  <Badge>{ENTITY_TYPE_LABELS[entity.type]}</Badge>
                  {entity.status === 'archived' ? (
                    <Badge tone="muted">已归档</Badge>
                  ) : (
                    <Badge tone="ok">正常</Badge>
                  )}
                  <span className="domain-mono domain-muted">
                    {entity.id} · r{entity.revision}
                  </span>
                </div>
                {entity.description ? (
                  <p className="domain-muted domain-small brain-entity__desc">{entity.description}</p>
                ) : null}
                <p className="domain-muted domain-small">更新 {formatLocalTime(entity.updatedAt)}</p>
                {renaming?.id === entity.id ? (
                  <form
                    className="brain-inline-form"
                    onSubmit={(event) => {
                      event.preventDefault()
                      void saveRename(entity)
                    }}
                  >
                    <input
                      className="domain-input"
                      value={renaming.name}
                      onChange={(event) => setRenaming({ id: entity.id, name: event.target.value })}
                      maxLength={80}
                      aria-label={`重命名 ${entity.name}`}
                    />
                    <Button type="submit" size="xs" disabled={entityBusy !== null}>
                      {entityBusy === `rename:${entity.id}` ? '保存中…' : '保存名称'}
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      onClick={() => setRenaming(null)}
                      disabled={entityBusy !== null}
                    >
                      取消
                    </Button>
                  </form>
                ) : (
                  <div className="brain-actions">
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => {
                        setEntityError(null)
                        setRenaming({ id: entity.id, name: entity.name })
                      }}
                      disabled={entityBusy !== null}
                      aria-label={`改名 ${entity.name}`}
                    >
                      改名
                    </Button>
                    {entity.status === 'active' && entity.type === 'project' ? (
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        onClick={() => {
                          setProjectFilter(entity.id)
                          setViewMode('documents')
                          setSelectedProposalId(null)
                          setRightTab('detail')
                        }}
                      >
                        按此项目筛选
                      </Button>
                    ) : null}
                    {entity.status === 'active' ? (
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        onClick={() => void archiveEntity(entity)}
                        disabled={entityBusy !== null}
                        aria-label={`归档${ENTITY_TYPE_LABELS[entity.type]} ${entity.name}`}
                      >
                        {entityBusy === `archive:${entity.id}` ? '归档中…' : '归档'}
                      </Button>
                    ) : null}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    )
  } else if (rightTab === 'preview') {
    rightTitle = '场景预览'
    rightMeta = '只读预览：不发送给模型，也不写入聊天输入'
    rightContent = (
      <div className="brain-stack">
        <Alert tone="warn">
          只预览可用记忆：不会自动发送给模型，也不会把正文拼进你的聊天输入；是否真正使用由后续任务按授权重新校验。
        </Alert>
        <form
          className="brain-stack"
          onSubmit={(event) => {
            event.preventDefault()
            void runPreview()
          }}
        >
          <div className="brain-form-grid">
            <Field label="项目">
              <select
                className="domain-select"
                value={previewProjectId}
                onChange={(event) => setPreviewProjectId(event.target.value)}
                aria-label="预览项目"
              >
                <option value="">不限项目</option>
                {activeProjects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="人设">
              <select
                className="domain-select"
                value={previewPersonaId}
                onChange={(event) => setPreviewPersonaId(event.target.value)}
                aria-label="预览人设"
              >
                <option value="">不限人设</option>
                {activePersonas.map((persona) => (
                  <option key={persona.id} value={persona.id}>
                    {persona.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="产品">
              <select
                className="domain-select"
                value={previewProductId}
                onChange={(event) => setPreviewProductId(event.target.value)}
                aria-label="预览产品"
              >
                <option value="">不限产品</option>
                {activeProducts.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="渠道">
              <select
                className="domain-select"
                value={previewChannel}
                onChange={(event) => setPreviewChannel(event.target.value)}
                aria-label="预览渠道"
              >
                {BRAIN_CHANNEL_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field
            label="用途说明（可选，≤200 字符）"
            hint="只作为预览条件，不代表已调用模型或已发送。"
          >
            <input
              className="domain-input"
              value={previewPurpose}
              onChange={(event) => setPreviewPurpose(event.target.value)}
              maxLength={200}
              placeholder="例如：写朋友圈开头"
              aria-label="预览用途"
            />
          </Field>
          <div className="brain-actions">
            <Button type="submit" size="sm" disabled={preview.kind === 'loading'}>
              <Eye size={14} aria-hidden="true" />
              {preview.kind === 'loading' ? '正在预览…' : '预览可用记忆'}
            </Button>
            <span className="domain-muted domain-small">选择项目只影响过滤范围，不改库授权。</span>
          </div>
        </form>

        {preview.kind === 'loading' ? (
          <DomainLoading label="正在按当前选择计算可用记忆…" />
        ) : null}
        {preview.kind === 'error' ? <Alert tone="danger">{preview.message}</Alert> : null}
        {preview.kind === 'results' ? (
          <div className="brain-stack">
            <div className="brain-preview-sel">
              <span>
                项目：
                {preview.result.selection.projectId
                  ? entityName(entities, preview.result.selection.projectId)
                  : '未选择'}
              </span>
              <span>
                人设：
                {preview.result.selection.personaId
                  ? entityName(entities, preview.result.selection.personaId)
                  : '未选择'}
              </span>
              <span>
                产品：
                {preview.result.selection.productId
                  ? entityName(entities, preview.result.selection.productId)
                  : '未选择'}
              </span>
              <span>渠道：{preview.result.selection.channel || '未选择'}</span>
              <span>用途：{preview.result.selection.purpose || '未填写'}</span>
            </div>
            <p className="domain-muted domain-small">
              评估 {preview.result.counts.evaluated} 条 · 可用 {preview.result.counts.included} 条；排除：隐私{' '}
              {preview.result.counts.excludedPrivate} · 有效期 {preview.result.counts.excludedValidity} ·
              已归档 {preview.result.counts.excludedArchived} · 其他项目{' '}
              {preview.result.counts.excludedProject} · 绑定不符 {preview.result.counts.excludedBinding} ·
              用途不符 {preview.result.counts.excludedPurpose}。
            </p>
            <div className="brain-actions">
              <Button
                type="button"
                size="sm"
                onClick={handoffPreviewToAssistant}
                disabled={preview.result.items.every((item) => previewIncluded[item.document.id] === false)}
              >
                带入右栏草稿（不发送）
              </Button>
              <span className="domain-muted domain-small">
                只带入上面勾选的条目并写入右侧助手输入框，仍需你核对后手动补充请求并发送；不会自动注入，也不会调用模型。
              </span>
            </div>
            {preview.result.items.length === 0 ? (
              <Alert tone="info">
                当前选择下没有可用记忆；不会退回使用其他项目或未授权资料。
              </Alert>
            ) : (
              <ul className="domain-list">
                {preview.result.items.map((item) => (
                  <li key={item.document.id} className="brain-preview-item">
                    <div className="brain-doc-item__top">
                      <label className="brain-preview-check">
                        <input
                          type="checkbox"
                          checked={previewIncluded[item.document.id] !== false}
                          onChange={(event) =>
                            setPreviewIncluded((prev) => ({
                              ...prev,
                              [item.document.id]: event.target.checked,
                            }))
                          }
                          aria-label={`带入记忆《${item.document.title}》`}
                        />
                        <span>带入</span>
                      </label>
                      <span className="brain-doc-item__title">{item.document.title}</span>
                      <span className="domain-mono domain-muted">v{item.document.revision}</span>
                    </div>
                    <p className="domain-prose domain-small">
                      {truncateText(item.document.body, 140) || '（正文为空）'}
                    </p>
                    <p className="domain-muted domain-small">
                      依据：{item.reasons.length > 0 ? item.reasons.join('；') : '（服务端未返回原因）'}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            {preview.result.missing.length > 0 ? (
              <Alert tone="warn">缺少条件或资料：{preview.result.missing.join('；')}</Alert>
            ) : null}
          </div>
        ) : null}
      </div>
    )
  } else {
    rightTitle = '模板与引擎'
    rightMeta = '模板字段、只读引擎状态、偏好记录与最近活动'
    rightContent = (
      <div className="brain-stack">
        <section className="brain-section">
          <h3 className="brain-h3">记忆模板</h3>
          <div className="brain-template-list">
            {templates.map((template) => (
              <details key={template.key} className="brain-template">
                <summary className="brain-template__summary">
                  <span className="brain-template__name">{template.name}</span>
                  <span className="domain-mono domain-muted">
                    {template.key} · v{template.version}
                  </span>
                  <Badge tone={template.builtIn ? 'muted' : 'accent'}>
                    {template.builtIn ? '内置' : '自定义'}
                  </Badge>
                </summary>
                <div className="brain-template__body">
                  <p className="domain-muted domain-small">{template.description || '（无说明）'}</p>
                  {template.fields.length === 0 ? (
                    <p className="domain-muted domain-small">
                      该模板没有附加字段，只保存标题与自由正文。
                    </p>
                  ) : (
                    <ul className="brain-field-list">
                      {template.fields.map((field) => (
                        <li key={field.key}>
                          <span>{field.label}</span>
                          <span className="domain-mono domain-muted">{field.key}</span>
                          <span className="domain-muted domain-small">
                            {TEMPLATE_FIELD_KIND_LABELS[field.kind]}
                            {field.required ? ' · 必填' : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="brain-actions">
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => openCreateWithTemplate(template)}
                    >
                      <Plus size={13} aria-hidden="true" />
                      用此模板新建记忆
                    </Button>
                  </div>
                </div>
              </details>
            ))}
          </div>
        </section>

        <details className="brain-template brain-custom-template">
          <summary className="brain-template__summary">
            <span className="brain-template__name">新建自定义模板</span>
            <span className="domain-muted domain-small">声明字段，不执行脚本</span>
          </summary>
          <form
            className="brain-template__body brain-stack"
            onSubmit={(event) => {
              event.preventDefault()
              void saveTemplate()
            }}
          >
            {templateError ? <Alert tone="danger">{templateError}</Alert> : null}
            <Field label="模板名称（必填，≤60 字符）">
              <input
                className="domain-input"
                value={templateNameInput}
                onChange={(event) => setTemplateNameInput(event.target.value)}
                maxLength={60}
                aria-label="自定义模板名称"
              />
            </Field>
            <Field label="说明（可选，≤240 字符）">
              <input
                className="domain-input"
                value={templateDescInput}
                onChange={(event) => setTemplateDescInput(event.target.value)}
                maxLength={240}
                aria-label="自定义模板说明"
              />
            </Field>
            <div className="brain-field-rows">
              {templateRows.map((row, index) => (
                <div key={index} className="brain-field-row">
                  <input
                    className="domain-input"
                    value={row.key}
                    onChange={(event) => updateTemplateRow(index, { key: event.target.value })}
                    placeholder="字段键，如 fact"
                    aria-label={`字段 ${index + 1} 键`}
                    maxLength={32}
                  />
                  <input
                    className="domain-input"
                    value={row.label}
                    onChange={(event) => updateTemplateRow(index, { label: event.target.value })}
                    placeholder="显示名，如 本人事实"
                    aria-label={`字段 ${index + 1} 显示名`}
                    maxLength={40}
                  />
                  <select
                    className="domain-select"
                    value={row.kind}
                    onChange={(event) =>
                      updateTemplateRow(index, { kind: event.target.value as BrainTemplateFieldKind })
                    }
                    aria-label={`字段 ${index + 1} 类型`}
                  >
                    {(Object.keys(TEMPLATE_FIELD_KIND_LABELS) as BrainTemplateFieldKind[]).map((kind) => (
                      <option key={kind} value={kind}>
                        {TEMPLATE_FIELD_KIND_LABELS[kind]}
                      </option>
                    ))}
                  </select>
                  <label className="domain-check">
                    <input
                      type="checkbox"
                      checked={row.required}
                      onChange={(event) => updateTemplateRow(index, { required: event.target.checked })}
                    />
                    必填
                  </label>
                  <button
                    type="button"
                    className="brain-icon-btn"
                    aria-label={`移除字段 ${index + 1}`}
                    onClick={() => removeTemplateRow(index)}
                    disabled={templateRows.length <= 1}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
            <div className="brain-actions">
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() =>
                  setTemplateRows((rows) => [
                    ...rows,
                    { key: '', label: '', kind: 'text', required: false },
                  ])
                }
                disabled={templateRows.length >= 30}
              >
                <Plus size={13} aria-hidden="true" />
                添加字段
              </Button>
              <Button type="submit" size="sm" disabled={templateBusy}>
                {templateBusy ? '保存中…' : '保存自定义模板'}
              </Button>
            </div>
          </form>
        </details>

        {snapshot ? (
          <>
            <section className="brain-section">
              <h3 className="brain-h3">本地引擎（只读真实状态）</h3>
              <dl className="brain-kv">
                <div>
                  <dt>引擎模式</dt>
                  <dd>{snapshot.engine.mode === 'local' ? '本地（local）' : snapshot.engine.mode}</dd>
                </div>
                <div>
                  <dt>状态 / 版本</dt>
                  <dd>
                    {snapshot.engine.state === 'ready' ? '就绪（ready）' : '降级（degraded）'} ·{' '}
                    {snapshot.engine.version}
                  </dd>
                </div>
                <div>
                  <dt>插件连接</dt>
                  <dd>
                    <Badge tone="muted">
                      {snapshot.engine.pluginConnected ? '已连接' : '未接入（false）'}
                    </Badge>
                  </dd>
                </div>
                <div>
                  <dt>自动捕获 / 空闲复盘</dt>
                  <dd>
                    <Badge tone="muted">
                      {snapshot.engine.autoCaptureActive ? '运行中' : '未启用（false）'}
                    </Badge>{' '}
                    <Badge tone="muted">
                      {snapshot.engine.idleReviewActive ? '运行中' : '未启用（false）'}
                    </Badge>
                  </dd>
                </div>
                <div>
                  <dt>策略 / 检索</dt>
                  <dd>
                    {snapshot.engine.strategy} · {snapshot.engine.searchBackend} ·{' '}
                    {snapshot.engine.semanticSearch ? '语义检索开' : '语义检索关（false）'}
                  </dd>
                </div>
                <div>
                  <dt>索引状态</dt>
                  <dd>{snapshot.engine.indexState}</dd>
                </div>
                <div>
                  <dt>上次错误</dt>
                  <dd>{snapshot.engine.lastErrorCode ?? '无'}</dd>
                </div>
              </dl>
              <p className="domain-muted domain-small">
                本地离线可用；手工保存才写入正式版本。Mnemon 插件未连接：自动捕获、空闲复盘、语义检索与索引均未启用；本页不显示可操作的假开关，也不启动模型或第二个引擎。
              </p>
            </section>

            <section className="brain-section">
              <h3 className="brain-h3">偏好记录（只读；自动执行未接入）</h3>
              <p className="domain-muted domain-small">
                以下为服务端保存的偏好值，仅作记录；当前不会触发自动建议、自动捕获或空闲复盘，未提供可写的启用开关。
              </p>
              <dl className="brain-kv">
                <div>
                  <dt>autoSuggest</dt>
                  <dd>
                    {snapshot.settings.autoSuggest ? '已记录为是' : '已记录为否'}（偏好记录；自动执行未接入）
                  </dd>
                </div>
                <div>
                  <dt>autoCapture</dt>
                  <dd>
                    {snapshot.settings.autoCapture ? '已记录为是' : '已记录为否'}（偏好记录；自动执行未接入）
                  </dd>
                </div>
                <div>
                  <dt>idleReview</dt>
                  <dd>
                    {snapshot.settings.idleReview ? '已记录为是' : '已记录为否'}（偏好记录；自动执行未接入）
                  </dd>
                </div>
                <div>
                  <dt>默认隐私</dt>
                  <dd>{PRIVACY_LABELS[snapshot.settings.defaultPrivacy]}</dd>
                </div>
                <div>
                  <dt>最大召回条数</dt>
                  <dd>{snapshot.settings.maxRecallItems}（偏好记录；自动执行未接入）</dd>
                </div>
                <div>
                  <dt>默认项目</dt>
                  <dd>
                    {snapshot.settings.defaultProjectId
                      ? entityName(entities, snapshot.settings.defaultProjectId)
                      : '未设置'}
                  </dd>
                </div>
                <div>
                  <dt>偏好修订</dt>
                  <dd>
                    r{snapshot.settings.revision} · 更新 {formatLocalTime(snapshot.settings.updatedAt)}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="brain-section">
              <h3 className="brain-h3">最近活动</h3>
              {snapshot.activities.length === 0 ? (
                <p className="domain-muted domain-small">暂无活动记录。</p>
              ) : (
                <ul className="domain-list brain-activity-list">
                  {snapshot.activities.slice(0, 8).map((activity) => (
                    <li key={activity.id} className="brain-activity">
                      <span className="brain-activity__kind">
                        {ACTIVITY_KIND_LABELS[activity.kind] ?? activity.kind}
                      </span>
                      <span className="domain-small">{activity.summary}</span>
                      <span className="domain-muted domain-small">
                        {formatLocalTime(activity.at)} · {activity.actor === 'user' ? '本人' : '系统'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="domain-muted domain-small">
                只显示服务端提供的固定摘要，不在此展示或拼接正文。
              </p>
            </section>
          </>
        ) : null}
      </div>
    )
  }

  /* ------------------------------ 列表渲染辅助 ------------------------------ */

  const renderDocItem = (doc: BrainDocument) => {
    const active = selectedDocId === doc.id && selectedProposalId === null && rightTab === 'detail'
    const searchHit = searchSnippetById.get(doc.id)
    return (
      <li key={doc.id}>
        <button
          type="button"
          className={`domain-list-item brain-doc-item${active ? ' domain-list-item--active' : ''}`}
          aria-pressed={active}
          onClick={() => selectDocument(doc)}
        >
          <span className="brain-doc-item__top">
            <span className="brain-doc-item__title">{doc.title}</span>
            <span className="brain-doc-item__version">v{doc.revision}</span>
          </span>
          <span className="brain-doc-item__badges">
            {documentStatusLabels(doc).map((label) => (
              <Badge key={label} tone={statusBadgeTone(label)}>
                {label}
              </Badge>
            ))}
            <Badge tone="accent">{templateName(templates, doc.templateKey)}</Badge>
            <Badge>{doc.type}</Badge>
            <Badge tone="muted">{SCOPE_LABELS[doc.scope]}</Badge>
          </span>
          <span className="domain-list-meta brain-doc-item__snippet">
            {searchHit
              ? summarizeText(searchHit.snippet, 110)
              : summarizeText(doc.body, 90) || '（正文为空）'}
          </span>
          <span className="domain-list-meta">
            更新 {formatLocalTime(doc.updatedAt)}
            {doc.projectId ? ` · ${entityName(entities, doc.projectId)}` : ''}
            {searchHit && searchHit.matchedIn.length > 0
              ? ` · 命中 ${searchHit.matchedIn
                  .map((field) => MATCHED_IN_LABELS[field] ?? field)
                  .join('/')}`
              : ''}
          </span>
        </button>
      </li>
    )
  }

  /* ------------------------------ 渲染 ------------------------------ */

  return (
    <DomainShell
      eyebrow="本页是真库：MyBrain"
      title={heroTitle}
      description={heroDescription}
      className="brain-shell"
      actions={
        <>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void load()}
            disabled={loading}
            aria-label="刷新本地记忆库快照"
          >
            <RefreshCw size={14} aria-hidden="true" />
            {loading ? '刷新中…' : '刷新'}
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={openCreate}
            aria-label={context === 'knowledge' ? '新建知识资料' : '新建记忆'}
          >
            <Plus size={14} aria-hidden="true" />
            {context === 'knowledge' ? '新建知识资料' : '新建记忆'}
          </Button>
        </>
      }
    >
      <DomainTabs
        tabs={MAIN_TABS}
        value={tab}
        onChange={(id: 'memory' | 'connections') => setTab(id)}
        label="我的记忆导航"
      />

      {notice ? (
        <Alert tone="ok">
          {notice}{' '}
          <button
            type="button"
            className="domain-link-button"
            onClick={() => setNotice(null)}
            aria-label="关闭提示"
          >
            关闭
          </button>
        </Alert>
      ) : null}

      {tab === 'connections' ? (
        <SystemConnections client={client} onOpenAssistantSettings={openSettingsGuide} />
      ) : loading && !snapshot ? (
        <DomainLoading label="正在读取本地 MyBrain 快照…" />
      ) : !snapshot ? (
        <Alert tone="danger">
          {loadError ?? '无法读取本地记忆库；请确认本机服务正在运行。'}{' '}
          <button type="button" className="domain-link-button" onClick={() => void load()}>
            重试读取
          </button>
        </Alert>
      ) : (
        <>
          {loadError ? (
            <Alert tone="danger">
              刷新失败：{loadError}{' '}
              <button
                type="button"
                className="domain-link-button"
                onClick={() => setLoadError(null)}
                aria-label="关闭刷新失败提示"
              >
                关闭
              </button>
            </Alert>
          ) : null}

          <p className="domain-muted domain-small brain-snapshot-line">
            快照 revision {snapshot.revision} · 列表、详情与预览均读取本机 MyBrain 真实库；本页不调用模型。
          </p>

          <div className="brain-layout">
            <aside className="brain-col brain-col--filters" aria-label="范围与筛选">
              <DomainPanel title="范围与筛选" meta="项目只影响列表与预览过滤，不改库授权">
                <div className="brain-stack">
                  <Field label="项目范围" hint="选中项目后显示该项目与个人/工作区通用条目">
                    <select
                      className="domain-select"
                      value={projectFilter}
                      onChange={(event) => setProjectFilter(event.target.value)}
                      aria-label="按项目筛选"
                    >
                      <option value="">全部项目</option>
                      {activeProjects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.name}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <div className="brain-field">
                    <span className="domain-field__label" id="brain-status-label">
                      状态
                    </span>
                    <div className="brain-segment" role="group" aria-labelledby="brain-status-label">
                      {STATUS_FILTERS.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          className={`brain-segment__item${
                            statusFilter === option.value ? ' brain-segment__item--active' : ''
                          }`}
                          aria-pressed={statusFilter === option.value}
                          onClick={() => setStatusFilter(option.value)}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Field label="类型">
                    <select
                      className="domain-select"
                      value={typeFilter}
                      onChange={(event) => setTypeFilter(event.target.value)}
                      aria-label="按类型筛选"
                    >
                      <option value="">全部类型</option>
                      {typeChoices.map((type) => (
                        <option key={type} value={type}>
                          {type === 'knowledge' ? 'knowledge（知识资料）' : type}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="模板">
                    <select
                      className="domain-select"
                      value={templateFilter}
                      onChange={(event) => setTemplateFilter(event.target.value)}
                      aria-label="按模板筛选"
                    >
                      <option value="">全部模板</option>
                      {templates.map((template) => (
                        <option key={template.key} value={template.key}>
                          {template.name}（{template.key}）
                        </option>
                      ))}
                    </select>
                  </Field>

                  <hr className="domain-divider" />

                  <div className="brain-view-switch" role="group" aria-label="列表视图">
                    <button
                      type="button"
                      className={`brain-view-btn${viewMode === 'documents' ? ' brain-view-btn--active' : ''}`}
                      aria-pressed={viewMode === 'documents'}
                      onClick={showDocuments}
                    >
                      全部记忆
                    </button>
                    <button
                      type="button"
                      className={`brain-view-btn${viewMode === 'pending' ? ' brain-view-btn--active' : ''}`}
                      aria-pressed={viewMode === 'pending'}
                      onClick={showPending}
                    >
                      待确认（{pendingList.length}）
                    </button>
                  </div>

                  <Button type="button" size="sm" variant="outline" onClick={openCreate}>
                    <Plus size={14} aria-hidden="true" />
                    {context === 'knowledge' ? '新建知识资料' : '新建记忆'}
                  </Button>
                  <p className="domain-muted domain-small">
                    待确认（{pendingList.length}）是真实收件箱数量；自动学习未接入，不会自动产生候选。
                  </p>
                </div>
              </DomainPanel>
            </aside>

            <section className="brain-col brain-col--list" aria-label={viewMode === 'pending' ? '待确认提案' : '记忆列表'}>
              <DomainPanel
                title={viewMode === 'pending' ? '待确认提案' : '记忆列表'}
                meta={listMeta}
                actions={
                  viewMode === 'pending' ? (
                    <Button type="button" size="xs" variant="ghost" onClick={showDocuments}>
                      返回全部记忆
                    </Button>
                  ) : null
                }
              >
                {viewMode === 'pending' ? (
                  <div className="brain-stack">
                    <p className="domain-muted domain-small">
                      只列出 status=pending 的真实提案；接受前不会改写正式记忆，拒绝不写入。
                    </p>
                    {pendingList.length === 0 ? (
                      <EmptyState
                        title="没有待确认的提案"
                        description="收件箱为空。当前自动学习与插件未接入，不会自动生成候选。"
                      />
                    ) : (
                      <ul className="domain-list">
                        {pendingList.map((proposal) => {
                          const active = selectedProposalId === proposal.id && rightTab === 'detail'
                          return (
                            <li key={proposal.id}>
                              <button
                                type="button"
                                className={`domain-list-item brain-proposal-item${
                                  active ? ' domain-list-item--active' : ''
                                }`}
                                aria-pressed={active}
                                onClick={() => selectProposal(proposal)}
                              >
                                <span className="brain-doc-item__top">
                                  <span className="brain-doc-item__title">
                                    {proposal.proposed.title}
                                  </span>
                                  <Badge tone={proposal.kind === 'new' ? 'accent' : 'warn'}>
                                    {PROPOSAL_KIND_LABELS[proposal.kind]}
                                  </Badge>
                                </span>
                                <span className="domain-list-meta">
                                  来源：{PROPOSAL_SOURCE_LABELS[proposal.sourceKind]} · 目标：
                                  {proposalTargetLabel(proposal)} · {formatLocalTime(proposal.createdAt)}
                                </span>
                                <span className="domain-list-meta">
                                  原话摘要：{summarizeText(proposal.sourceText, 80) || '（无来源原话）'}
                                </span>
                                <span className="domain-list-meta">
                                  理由：{summarizeText(proposal.rationale, 80) || '（未提供理由）'}
                                </span>
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </div>
                ) : (
                  <div className="brain-stack">
                    <form
                      className="brain-search"
                      role="search"
                      onSubmit={(event) => {
                        event.preventDefault()
                        void executeSearch(query)
                      }}
                    >
                      <input
                        className="domain-input"
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="搜索标题、正文或标签"
                        aria-label="搜索记忆"
                        maxLength={200}
                      />
                      <Button
                        type="submit"
                        size="sm"
                        variant="outline"
                        disabled={!trimmedQuery}
                        aria-label="提交搜索"
                      >
                        搜索
                      </Button>
                    </form>
                    <p className="domain-muted domain-small brain-search-hint">
                      输入即查询真实记忆库（/brain/search；全文检索不返回 private 条目）；清空后仅按当前快照在本页本地过滤。
                    </p>

                    {searchActive ? (
                      searchLoadingActive ? (
                        <DomainLoading label="正在搜索真实记忆…" />
                      ) : searchErrorActive ? (
                        <Alert tone="danger">
                          {search.kind === 'error' ? search.message : '搜索失败。'}{' '}
                          <button
                            type="button"
                            className="domain-link-button"
                            onClick={() => void executeSearch(query)}
                          >
                            重试搜索
                          </button>
                        </Alert>
                      ) : visibleDocs.length === 0 ? (
                        <EmptyState
                          title="没有找到匹配的记忆"
                          description="没有命中当前可用版本；可调整关键词或筛选，或手写一条新记忆。"
                          actions={
                            <Button type="button" size="sm" onClick={openCreate}>
                              <Plus size={14} aria-hidden="true" />
                              新建记忆
                            </Button>
                          }
                        />
                      ) : (
                        <ul className="domain-list brain-doc-list">
                          {visibleDocs.map((doc) => renderDocItem(doc))}
                        </ul>
                      )
                    ) : localFiltered.length === 0 ? (
                      documents.length === 0 ? (
                        <EmptyState
                          icon={<Database size={18} />}
                          title="MyBrain 里还没有正式记忆"
                          description="列表与正文直接来自本机 MyBrain 真实库；保存需你手工确认，自动学习与插件未接入。"
                          actions={
                            <>
                              <Button type="button" size="sm" onClick={openCreate}>
                                <Plus size={14} aria-hidden="true" />
                                {context === 'knowledge' ? '新建知识资料' : '手写第一条记忆'}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setRightTab('entities')}
                              >
                                创建项目 / 人设 / 产品
                              </Button>
                            </>
                          }
                        />
                      ) : (
                        <EmptyState
                          icon={<Database size={18} />}
                          title="当前筛选下没有记忆"
                          description="可以清除筛选查看其他真实资料，或手写一条新记忆。"
                          actions={
                            <>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={clearFilters}
                              >
                                清除筛选
                              </Button>
                              <Button type="button" size="sm" onClick={openCreate}>
                                <Plus size={14} aria-hidden="true" />
                                新建记忆
                              </Button>
                            </>
                          }
                        />
                      )
                    ) : (
                      <ul className="domain-list brain-doc-list">
                        {visibleDocs.map((doc) => renderDocItem(doc))}
                      </ul>
                    )}
                  </div>
                )}
              </DomainPanel>
            </section>

            <aside className="brain-col brain-col--detail" aria-label="详情与工具">
              <DomainTabs
                tabs={RIGHT_TABS}
                value={rightTab}
                onChange={(id: RightTab) => setRightTab(id)}
                label="详情与工具面板"
              />
              <DomainPanel title={rightTitle} meta={rightMeta}>
                {rightContent}
              </DomainPanel>
            </aside>
          </div>
        </>
      )}

      {editor ? (
        <DomainDialog
          open
          wide
          title={
            editor.mode === 'edit'
              ? `编辑记忆 · ${editor.document.title}`
              : context === 'knowledge'
                ? '新建知识资料'
                : '新建记忆'
          }
          onClose={closeEditor}
          footer={
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={closeEditor}
                disabled={saving}
              >
                取消
              </Button>
              <Button type="button" size="sm" onClick={() => void submitEditor()} disabled={saving}>
                {saving ? '保存中…' : editor.mode === 'edit' ? '保存新版本' : '保存记忆'}
              </Button>
            </>
          }
        >
          <form
            id="brain-document-form"
            className="brain-stack"
            aria-busy={saving}
            onSubmit={(event) => {
              event.preventDefault()
              void submitEditor()
            }}
          >
            <fieldset className="brain-fieldset" disabled={saving}>
              {editor.mode === 'edit' ? (
                <Alert tone="info">
                  正在编辑《{editor.document.title}》v{editor.document.revision}（
                  {editor.document.id}）。保存会携带 expectedRevision 与 expectedHash 写入新版本，不改写旧版本。
                </Alert>
              ) : (
                <p className="domain-muted domain-small">
                  保存即由你手工确认写入 MyBrain 正式版本；不会发送给模型，也不会自动学习。
                </p>
              )}

              {editorError ? <Alert tone="danger">{editorError}</Alert> : null}

              <Field label="标题（必填，≤200 字符）">
                <input
                  className="domain-input"
                  value={form.title}
                  onChange={(event) => updateForm({ title: event.target.value })}
                  maxLength={200}
                  placeholder="这条记忆的标题"
                  aria-label="记忆标题"
                />
              </Field>

              <Field label="正文（纯文本，最多 60000 字符；不做 Markdown/HTML 渲染）">
                <textarea
                  className="domain-textarea brain-textarea--body"
                  value={form.body}
                  onChange={(event) => updateForm({ body: event.target.value })}
                  rows={9}
                  maxLength={60000}
                  placeholder="写下当前采纳的正式内容…"
                  aria-label="记忆正文"
                />
              </Field>

              <div className="brain-form-grid">
                <Field label="模板">
                  <select
                    className="domain-select"
                    value={form.templateKey}
                    onChange={(event) => handleTemplateChange(event.target.value)}
                    aria-label="记忆模板"
                  >
                    {form.templateKey &&
                    !templates.some((template) => template.key === form.templateKey) ? (
                      <option value={form.templateKey}>{form.templateKey}（未在模板列表）</option>
                    ) : null}
                    {templates.map((template) => (
                      <option key={template.key} value={template.key}>
                        {template.name}（{template.key}）
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="类型（选模板时默认填入模板键，可改）">
                  <input
                    className="domain-input"
                    value={form.type}
                    onChange={(event) => updateForm({ type: event.target.value })}
                    maxLength={64}
                    placeholder="如 knowledge"
                    aria-label="记忆类型"
                  />
                </Field>
                <Field label="范围">
                  <select
                    className="domain-select"
                    value={form.scope}
                    onChange={(event) => handleScopeChange(event.target.value as BrainScope)}
                    aria-label="记忆范围"
                  >
                    <option value="personal">个人（personal）</option>
                    <option value="workspace">工作区（workspace）</option>
                    <option value="project">项目（project）</option>
                  </select>
                </Field>
                <Field label="项目（范围=项目时必填；其他范围置空）">
                  <select
                    className="domain-select"
                    value={form.projectId}
                    onChange={(event) => updateForm({ projectId: event.target.value })}
                    disabled={form.scope !== 'project'}
                    aria-label="绑定项目"
                  >
                    <option value="">
                      {form.scope === 'project' ? '请选择项目…' : '不适用（仅项目范围）'}
                    </option>
                    {formProjectOptions.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                        {project.status === 'archived' ? '（已归档）' : ''}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="人设绑定（可选）">
                  <select
                    className="domain-select"
                    value={form.personaId}
                    onChange={(event) => updateForm({ personaId: event.target.value })}
                    aria-label="绑定人设"
                  >
                    <option value="">不绑定人设</option>
                    {personas.map((persona) => (
                      <option key={persona.id} value={persona.id}>
                        {persona.name}
                        {persona.status === 'archived' ? '（已归档）' : ''}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="产品绑定（可选）">
                  <select
                    className="domain-select"
                    value={form.productId}
                    onChange={(event) => updateForm({ productId: event.target.value })}
                    aria-label="绑定产品"
                  >
                    <option value="">不绑定产品</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name}
                        {product.status === 'archived' ? '（已归档）' : ''}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="渠道绑定（可选，安全键）">
                  <select
                    className="domain-select"
                    value={form.channel}
                    onChange={(event) => updateForm({ channel: event.target.value })}
                    aria-label="绑定渠道"
                  >
                    {BRAIN_CHANNEL_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                    {form.channel &&
                    !BRAIN_CHANNEL_OPTIONS.some((option) => option.value === form.channel) ? (
                      <option value={form.channel}>{form.channel}（当前值）</option>
                    ) : null}
                  </select>
                </Field>
                <Field label="规则键（可选，如 opening / banned）">
                  <input
                    className="domain-input"
                    value={form.ruleKey}
                    onChange={(event) => updateForm({ ruleKey: event.target.value })}
                    maxLength={64}
                    placeholder="ruleKey，可留空"
                    aria-label="规则键"
                  />
                </Field>
                <Field label="隐私">
                  <select
                    className="domain-select"
                    value={form.privacy}
                    onChange={(event) => updateForm({ privacy: event.target.value as BrainPrivacy })}
                    aria-label="隐私级别"
                  >
                    <option value="private">仅本人（private）</option>
                    <option value="internal">工作台内部（internal）</option>
                    <option value="public">可引用外发（public）</option>
                  </select>
                </Field>
                <Field label="标签（逗号分隔，最多 30 个，每个 ≤40 字符）">
                  <input
                    className="domain-input"
                    value={form.tags}
                    onChange={(event) => updateForm({ tags: event.target.value })}
                    placeholder="如：口播, 朋友圈"
                    aria-label="记忆标签"
                  />
                </Field>
              </div>

              <Field label="版本说明（可选，≤1000 字符）">
                <input
                  className="domain-input"
                  value={form.revisionNote}
                  onChange={(event) => updateForm({ revisionNote: event.target.value })}
                  maxLength={1000}
                  placeholder="本次修改原因或依据；仅作修订说明"
                  aria-label="版本说明"
                />
              </Field>

              <p className="domain-muted domain-small">
                绑定只收窄适用对象，留空表示未绑定，不自动视为全局；隐私与权限最终由服务端校验。
              </p>
            </fieldset>
          </form>
        </DomainDialog>
      ) : null}

      {historyDoc ? (
        <DomainDialog
          open
          wide
          title={`历史版本 · ${historyCurrent?.title ?? historyDoc.title}`}
          onClose={closeHistory}
          footer={
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={closeHistory}
              disabled={historyBusy}
            >
              关闭
            </Button>
          }
        >
          <div className="brain-stack">
            <p className="domain-muted domain-small">
              当前版本 v{historyCurrent?.revision ?? '?'} · {historyCurrent?.id}。恢复只追加新版本，不改写旧修订；历史来自 /brain/history 真实回执。
            </p>
            {historyLoading ? <DomainLoading label="正在读取历史修订…" /> : null}
            {historyError ? <Alert tone="danger">{historyError}</Alert> : null}
            {history && !historyLoading ? (
              history.revisions.length === 0 ? (
                <p className="domain-muted domain-small">没有历史修订。</p>
              ) : (
                <ol className="domain-list brain-history-list">
                  {[...history.revisions]
                    .sort((a, b) => b.meta.revision - a.meta.revision)
                    .map((entry) => {
                      const meta = entry.meta
                      const isCurrent =
                        meta.revision === (historyCurrent?.revision ?? history.currentRevision)
                      return (
                        <li key={meta.revision} className="brain-history-item">
                          <div className="brain-doc-item__top">
                            <span className="brain-doc-item__title">
                              v{meta.revision} · {meta.title}
                            </span>
                            <span className="domain-pill-row">
                              {isCurrent ? <Badge tone="ok">当前版本</Badge> : null}
                              <Badge>{AUTHORITY_LABELS[meta.authority]}</Badge>
                              <Badge tone="muted">{PRIVACY_LABELS[meta.privacy]}</Badge>
                            </span>
                          </div>
                          <p className="domain-list-meta">
                            时间 {formatLocalTime(meta.createdAt)} · 来源{' '}
                            {AUTHORITY_LABELS[meta.authority]} / {ATTRIBUTION_LABELS[meta.attribution]}
                            {meta.restoredFrom ? ` · 恢复自 v${meta.restoredFrom}` : ''}
                          </p>
                          <p className="domain-list-meta">
                            说明：{meta.revisionNote || '（无版本说明）'} · hash {formatHash(meta.hash)}
                          </p>
                          <pre className="domain-prose brain-quote brain-quote--small">
                            {truncateText(entry.document.body, 800) || '（正文为空）'}
                          </pre>
                          {!isCurrent ? (
                            restoreTarget === meta.revision ? (
                              <div
                                className="brain-confirm"
                                role="group"
                                aria-label={`确认恢复 v${meta.revision}`}
                              >
                                <Alert tone="warn">
                                  确认把 v{meta.revision} 的内容恢复为新版本？当前 v
                                  {historyCurrent?.revision ?? '?'} 不会被删除，旧版本都保留在历史中。
                                </Alert>
                                <div className="brain-actions">
                                  <Button
                                    type="button"
                                    size="xs"
                                    onClick={() => void restoreRevision(meta.revision)}
                                    disabled={historyBusy}
                                  >
                                    {historyBusy ? '恢复中…' : '确认恢复为新版本'}
                                  </Button>
                                  <Button
                                    type="button"
                                    size="xs"
                                    variant="ghost"
                                    onClick={() => setRestoreTarget(null)}
                                    disabled={historyBusy}
                                  >
                                    取消
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <div className="brain-actions">
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="outline"
                                  onClick={() => setRestoreTarget(meta.revision)}
                                  disabled={historyBusy}
                                >
                                  恢复为新版本
                                </Button>
                              </div>
                            )
                          ) : null}
                        </li>
                      )
                    })}
                </ol>
              )
            ) : null}
          </div>
        </DomainDialog>
      ) : null}

      {deleteDoc ? (
        <DomainDialog
          open
          title={`永久删除 · ${deleteDoc.title}`}
          onClose={closeDelete}
          footer={
            <>
              <Button type="button" size="sm" variant="ghost" onClick={closeDelete} disabled={deleting}>
                取消
              </Button>
              {deletePreview && !deleteLoading ? (
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => void confirmDelete()}
                  disabled={deleting}
                >
                  {deleting ? '正在删除…' : '确认永久删除（不可恢复）'}
                </Button>
              ) : null}
            </>
          }
        >
          <div className="brain-stack">
            {deleteLoading || (!deletePreview && !deleteError) ? (
              <DomainLoading label="正在核对删除影响并生成一次性票据…" />
            ) : null}
            {deleteError ? (
              <Alert tone="danger">
                {deleteError}{' '}
                {!deleteLoading ? (
                  <button
                    type="button"
                    className="domain-link-button"
                    onClick={() => void openDelete(deleteDoc)}
                  >
                    重新生成删除预览
                  </button>
                ) : null}
              </Alert>
            ) : null}
            {deletePreview && !deleteLoading ? (
              <>
                <Alert tone="danger">
                  永久删除不可恢复（irreversible）。请先核对以下影响清单，再二次确认；旧版本、关联提案与来源引用将一并清理。
                </Alert>
                <dl className="brain-kv">
                  <div>
                    <dt>文档</dt>
                    <dd>
                      《{deletePreview.title}》 {deletePreview.documentId}@v{deletePreview.revision}
                    </dd>
                  </div>
                  <div>
                    <dt>内容哈希</dt>
                    <dd className="domain-mono" title={deletePreview.hash}>
                      {formatHash(deletePreview.hash)}
                    </dd>
                  </div>
                  <div>
                    <dt>影响清单</dt>
                    <dd>
                      修订 {deletePreview.impacts.revisions} 个 · 关联提案{' '}
                      {deletePreview.impacts.proposals} 条 · 原件来源{' '}
                      {deletePreview.impacts.sources} 条 · 对话来源{' '}
                      {deletePreview.impacts.conversationSources} 条
                    </dd>
                  </div>
                  <div>
                    <dt>范围说明</dt>
                    <dd>{deletePreview.scopeNote}</dd>
                  </div>
                  <div>
                    <dt>一次性票据</dt>
                    <dd>已生成，仅本次确认有效，过期需重新预览。</dd>
                  </div>
                  <div>
                    <dt>票据过期</dt>
                    <dd>{formatLocalTime(deletePreview.expiresAt)}</dd>
                  </div>
                </dl>
              </>
            ) : null}
          </div>
        </DomainDialog>
      ) : null}
    </DomainShell>
  )
}
