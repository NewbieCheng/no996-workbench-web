/**
 * No996 Workbench Knowledge — official DSH Web Client half.
 *
 * Additive seats only:
 *   - sidebar.panellist entry "知识库" (id/order 45)
 *   - main keyed panel with the SAME key (`no996.workbench-knowledge`)
 *   - conversation.session.panel.section `no996.knowledge.summary` (order 60)
 *
 * Every row is live Host data from the same-origin `/api/workbench-knowledge`
 * routes. No sample data, no iframe, no second theme, no automatic panel
 * selection, no model calls. The session sidebar only reads the real
 * `sessionId` handed in by the Session panel runtime.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Checkbox,
  IconBrowseOutlineRegular,
  IconCheckOutlineRegular,
  IconChevronDownOutlineRegular,
  IconChevronLeftOutlineRegular,
  IconChevronRightOutlineRegular,
  IconClockOutlineRegular,
  IconCompareSplitOutlineRegular,
  IconCopyOutlineRegular,
  IconEditOutlineRegular,
  IconEllipsisOutlineRegular,
  IconEyeOutlineRegular,
  IconFolderCloseRegular,
  IconFolderOpenRegular,
  IconLayersOutlineRegular,
  IconListPenOutlineRegular,
  IconPlusOutlineRegular,
  IconRefreshOutlineRegular,
  IconSearchOutlineRegular,
  IconSettingsOutlineRegular,
  IconSkillOutlineRegular,
  IconTrashOutlineRegular,
  MarkdownDelegateProvider,
  MarkdownText,
  fileSizeText,
  writeClipboard,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  Banner,
  Button,
  Chip,
  ConfirmDialog,
  Dialog,
  EmptyState,
  IconButton,
  Input,
  MenuButton,
  PageBody,
  PageHeader,
  PageShell,
  Pressable,
  SearchField,
  Segmented,
  Select,
  acquireSharedStyle,
  SkeletonRows,
  TextArea,
} from '../../../../shared/workbench-ui/client/ui'
import {
  createApiClient,
  describeWorkbenchError,
  errorCodeOf,
  isAbortError,
  isApiError,
} from '../../../../shared/workbench-ui/client/api'
import {
  UiModeSwitch,
  uiModeStorageKey,
  useUiMode,
} from '../../../../shared/workbench-ui/client/ui-mode'
import css from './styles.css'
import onboardingCss from './onboarding.css'
import panelCss from './panel.css'
import {
  KNOWLEDGE_TAB_DEFS,
  knowledgeConnectionState,
  knowledgeDefaultTab,
  knowledgeHeaderStatus,
  knowledgeHomeView,
  knowledgePermissionState,
  knowledgeRootSourceLabel,
} from './ui-mode-model'
import {
  deliveryLabelOf,
  deliveryStateOf,
  fileNameOfRel,
  filterProjects,
  filterRecentDays,
  filterSkills,
  formatClockTime,
  formatDayLabel,
  formatRelativeDateTime,
  groupRecentChanges,
  libraryKeyOfMeta,
  parseStarredProjects,
  projectCategories,
  projectCategory,
  projectDisplayName,
  projectHistoryFromChanges,
  projectProgressText,
  projectStatusLabel,
  projectUpdatedAt,
  skillCategories,
  sortProjects,
  starredStorageKey,
  toggleStarredProject,
  topProjects,
  type ProjectSortMode,
  type RecentKindFilter,
} from './knowledge/project-model'
import { KnowledgeOnboarding } from './onboarding'
import {
  KnowledgeComposerButton,
  KnowledgePanelTab,
  KnowledgeSourcesTail,
  KnowledgeSummary,
} from './panel'
import {
  KnowledgeErrorView,
  KnowledgeLoadingView,
  KnowledgeOverview,
  KnowledgeUnconfiguredView,
} from './overview'
import {
  buildKnowledgeOverview,
  filterKnowledgeTree,
  knowledgeCategoryLabel,
  knowledgeCategoryOfRel,
  type ChangeLogState,
  type KnowledgeCategory,
} from './overview-model'
import {
  buildDirOptions,
  canReconfigureRoot,
  changeTypeLabel,
  changeTypeTone,
  clickableChangeRel,
  countFiles,
  derivePanelState,
  deriveSideState,
  editorModeOf,
  editorStateFromDoc,
  effectiveEditorView,
  explainRootError,
  filterSearchResultsByCategory,
  filterSidebarFiles,
  formatFullTime,
  formatTime,
  invalidSkillsOf,
  isoFromMtime,
  libKeyOf,
  mergeChangeLog,
  normalizeTemplateChildren,
  panelEmptyLibrary,
  panelOffline,
  panelReadOnly,
  pendingDraftsByProject,
  shortHash,
  skillHash,
  skillIsValid,
  skillSourceText,
  walkDirs,
  walkFiles,
  buildSideProjectOptions,
  type EditorState,
  type TreeNode,
} from './knowledge/model'
import {
  resolveLocalDocumentRel,
  resolveLocalImageUrl,
  resolveMentionRel,
} from './knowledge/markdown-links'
import {
  friendlySplitOpenError,
  readSeen,
  recordPendingSplitFeedback,
  requestKnowledgeIntent,
  seenStorageKey,
  setSidebarService,
  sidebarRuntime,
  subscribeKnowledgeIntent,
  takePendingIntent,
  takePendingSplitFeedback,
  waitForSidebarSession,
  waitSidebarDelay,
  waitSidebarFrame,
  writeSeen,
  type Tab,
} from './knowledge/sidebar-runtime'

export const name = 'no996-workbench-knowledge-client'
export const inject = ['slots', 'layout']

const PANEL_KEY = 'no996.workbench-knowledge'
const API_PREFIX = '/api/workbench-knowledge'
const POLL_MS = 2500
const HIDDEN_POLL_MS = 10000
const LONG_POLL_WAIT_MS = 20000
const LONG_POLL_TIMEOUT_MS = 28000

/* ------------------------------- transport ------------------------------- */

const api = createApiClient(API_PREFIX, {
  networkMessage: '无法连接到知识库服务，请确认当前 DSH Host 仍在运行。',
  readFailedMessage: '读取知识库响应失败，请稍后重试。',
  forbiddenMessage: '当前身份无权访问该知识库路径。',
  notFoundMessage: '知识库接口未挂载（404）。',
})

function errorStatus(error: unknown): number {
  return isApiError(error) ? error.status : 0
}

/* --------------------------- markdown reading ---------------------------- */

const MARKDOWN_LABELS = {
  code: { copyLabel: '复制', copiedLabel: '已复制' },
  footnotes: '脚注',
}

const LIGHTBOX_LABELS = {
  dialog: '图片预览',
  close: '关闭',
  open: '查看大图',
  loading: '正在载入图片…',
  failed: '图片载入失败',
}

const NOOP_FILE_DRAG: any = {
  prepare: async () => ({ start: () => false, release: () => {} }),
  reportFailure: () => {},
}

function libraryRawUrl(rel: string): string {
  if (typeof window === 'undefined' || !window.location) return ''
  return new URL('/api/workbench-knowledge/raw?rel=' + encodeURIComponent(rel), window.location.origin).href
}

function MarkdownReader({ rel, content, knownFiles, onOpenFile, emptyHint, className = '' }: {
  rel: string
  content: string
  knownFiles?: ReadonlySet<string> | null
  onOpenFile: (rel: string) => void
  emptyHint?: string
  className?: string
}) {
  const openFile = useCallback((path: string) => {
    const target = resolveLocalDocumentRel(rel, path)
    if (target) onOpenFile(target)
  }, [rel, onOpenFile])
  const openExternalLink = useCallback((href: string) => {
    if (typeof window === 'undefined') return
    try { window.open(href, '_blank', 'noopener,noreferrer') } catch { /* ignore */ }
  }, [])
  const pathImages = useMemo(() => ({
    resolve: (value: string) => resolveLocalImageUrl(rel, value, libraryRawUrl),
  }), [rel])
  const fileImages = useMemo(() => ({
    fileDrag: NOOP_FILE_DRAG,
    resolve: (path: string) => resolveLocalImageUrl(rel, path, libraryRawUrl),
    labels: LIGHTBOX_LABELS,
  }), [rel])
  const fileMentions = useMemo(() => ({
    resolve: (value: string) => {
      const target = resolveMentionRel(rel, value, knownFiles)
      if (!target) return undefined
      return { open: () => onOpenFile(target), label: value, title: target }
    },
  }), [rel, knownFiles, onOpenFile])

  if (!content.trim()) {
    return (
      <div className={`nkb-reader ${className}`.trim()} data-nkb-reader={rel}>
        <EmptyState compact title="空白文档" hint={emptyHint ?? '该文档暂无内容。'} />
      </div>
    )
  }
  return (
    <div className={`nkb-reader ${className}`.trim()} data-nkb-reader={rel}>
      <div className="nkb-reader__body">
        <MarkdownDelegateProvider openFile={openFile} fileImages={fileImages as any} openExternalLink={openExternalLink}>
          <MarkdownText
            text={content}
            labels={MARKDOWN_LABELS}
            pathImages={pathImages}
            fileMentions={fileMentions}
            omitHtml={false}
            variant="body"
          />
        </MarkdownDelegateProvider>
      </div>
    </div>
  )
}

/* ------------------------ right sidebar reader split --------------------- */

const READER_TAB_ID = 'no996.workbench-knowledge/reader'
const READER_KIND = 'no996-knowledge-reader'
const READER_CONTENT_KEY = 'knowledge-reader'
const PANEL_TAB_ID = 'no996.workbench-knowledge/panel'
const PANEL_KIND = 'no996-knowledge-panel'
const PANEL_CONTENT_KEY = 'knowledge-panel'
const NO_SESSION_SPLIT_MESSAGE = '请先新建或选择一个会话，再使用分屏阅读'

/* --------------------------------- icons --------------------------------- */

type IconProps = { size?: number }
function KnowledgeGlyph({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z" />
      <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
      <path d="M9 7.5h6.5M9 11h4.5" />
    </svg>
  )
}
/* --------------------------------- types --------------------------------- */

/* ------------------------------- setup view ------------------------------ */

function SetupView({ meta, mode = 'setup', onDone, onCancel, onBack }: {
  meta: any; mode?: 'setup' | 'reconfigure'; onDone: (result: any) => Promise<void> | void; onCancel?: () => void; onBack?: () => void
}) {
  const initialRoot = meta?.configured && meta?.root ? String(meta.root) : ''
  const rootLocked = Boolean(meta?.configured && (meta?.settingsEditable === false || meta?.rootSource === 'config' || String(meta?.rootSource || '').startsWith('env')))
  const [rootInput, setRootInput] = useState(initialRoot)
  const [preview, setPreview] = useState<any | null>(null)
  const [busy, setBusy] = useState<'preview' | 'confirm' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const [includeTemplates, setIncludeTemplates] = useState(false)

  const aliveRef = useRef(true)
  const seqRef = useRef(0)
  const ctrlRef = useRef<AbortController | null>(null)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      seqRef.current += 1
      try { ctrlRef.current?.abort() } catch { /* ignore */ }
    }
  }, [])

  const invalidatePreview = () => {
    seqRef.current += 1
    try { ctrlRef.current?.abort() } catch { /* ignore */ }
    ctrlRef.current = null
    setPreview(null)
    setError(null)
    setSaved(null)
  }

  const runPreview = async () => {
    const trimmed = rootInput.trim() || (meta?.configured && meta?.root ? String(meta.root) : '')
    if (!trimmed) { setError('请先填写知识库目录的绝对路径。'); setPreview(null); return }
    seqRef.current += 1
    const seq = seqRef.current
    try { ctrlRef.current?.abort() } catch { /* ignore */ }
    const ctrl = new AbortController()
    ctrlRef.current = ctrl
    setBusy('preview'); setError(null); setSaved(null); setPreview(null)
    try {
      const result = await api('/bootstrap/preview', { method: 'POST', body: { dataRoot: trimmed }, signal: ctrl.signal, timeoutMs: 20000 })
      if (!aliveRef.current || seq !== seqRef.current) return
      setPreview(result)
    } catch (e) {
      if (!aliveRef.current || seq !== seqRef.current) return
      if (isAbortError(e)) return
      setError(describeWorkbenchError(e))
    } finally {
      if (aliveRef.current && seq === seqRef.current) setBusy(null)
    }
  }

  const confirm = async () => {
    if (!preview) return
    const trimmed = rootInput.trim() || (meta?.configured && meta?.root ? String(meta.root) : '')
    if (!trimmed) { setError('请先填写知识库目录的绝对路径。'); return }
    if (busy) return
    const dirs: any[] = Array.isArray(preview.dirs) ? preview.dirs : []
    const templateSubdirs: string[] = []
    for (const d of dirs) {
      const kids = normalizeTemplateChildren(d?.children)
      if (kids.length === 0) continue
      for (const child of kids) templateSubdirs.push(`${d.name}/${child}`)
    }
    let body: any
    if (includeTemplates) {
      body = templateSubdirs.length > 0 ? { dataRoot: trimmed, subdirs: templateSubdirs } : { dataRoot: trimmed, includeTemplates: true }
    } else {
      body = { dataRoot: trimmed, subdirs: [] }
    }
    seqRef.current += 1
    const seq = seqRef.current
    try { ctrlRef.current?.abort() } catch { /* ignore */ }
    const ctrl = new AbortController()
    ctrlRef.current = ctrl
    setBusy('confirm'); setError(null); setSaved(null)
    try {
      // Reconfiguring an already-initialized library switches the configured
      // data root through /config. A target that already contains a library is
      // loaded as-is; an empty target lands on the normal initialization
      // wizard after the Host rebinds. Fresh setup keeps using bootstrap.
      const result = mode === 'reconfigure'
        ? await api('/config', { method: 'POST', body: { dataRoot: trimmed }, signal: ctrl.signal, timeoutMs: 30000 })
        : await api('/bootstrap/confirm', { method: 'POST', body, signal: ctrl.signal, timeoutMs: 30000 })
      if (!aliveRef.current || seq !== seqRef.current) return
      const createdCount = Array.isArray(result?.created) ? result.created.length : 0
      const conflictCount = Array.isArray(result?.conflicts) ? result.conflicts.length : 0
      setSaved(mode === 'reconfigure'
        ? '已切换到新的知识库位置。'
        : `初始化完成：新建 ${createdCount} 个目录${conflictCount ? `，跳过 ${conflictCount} 个冲突路径` : ''}。`)
      await onDone(result)
    } catch (e) {
      if (!aliveRef.current || seq !== seqRef.current) return
      if (isAbortError(e)) return
      setError(describeWorkbenchError(e))
    } finally {
      if (aliveRef.current) setBusy(null)
    }
  }

  const dirs: any[] = preview && Array.isArray(preview.dirs) ? preview.dirs : []
  const counts = {
    missing: dirs.filter((d) => d.status === 'missing').length,
    existing: dirs.filter((d) => d.status === 'existing').length,
    conflict: dirs.filter((d) => d.status === 'conflict').length,
  }
  let templateCount = 0
  for (const d of dirs) {
    const fromPreview = normalizeTemplateChildren(d?.children)
    const fallback = fromPreview.length > 0 ? fromPreview : normalizeTemplateChildren((meta?.template ?? []).find((t: any) => t?.name === d?.name)?.children)
    templateCount += fallback.length
  }
  const rootErrorText = explainRootError(meta?.rootError)

  return (
    <div className="nkb-setup" data-nkb-setup={mode} data-nkb-setup-mode={mode}>
      <section className="nkb-panel nkb-setup__panel">
        <div className="nkb-setup__head">
          <div className="nkb-setup__headcopy">
            {onBack ? (
              <div>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<IconChevronLeftOutlineRegular size={15} />}
                  onClick={onBack}
                  disabled={busy !== null}
                  data-nkb-setup-back=""
                >返回</Button>
              </div>
            ) : null}
            <h2 className="nkb-setup__title">{mode === 'reconfigure' ? '重新配置知识库位置' : meta?.configured ? '初始化知识库' : '选择知识库位置'}</h2>
            <p className="nkb-setup__lead">
              知识库是保存在你电脑上的 Markdown 文件夹，遵循 11 大目录框架。请选择一个可写的绝对目录；插件不会扫描其他目录，也不会覆盖已有内容。确认前会先只读检查目录，只有确认后才会写入缺失目录。
            </p>
          </div>
          {onCancel ? (
            <Button variant="ghost" size="sm" onClick={onCancel} disabled={busy !== null} data-nkb-setup-cancel="">取消</Button>
          ) : null}
        </div>
        {rootErrorText ? <Banner tone="warn" role="alert" data-nkb-root-error="">{rootErrorText}</Banner> : null}
        <div className="nkb-setup__form">
          <Input
            className="nkb-setup__input"
            containerClassName="nkb-setup__inputwrap"
            value={rootInput}
            onChange={(e) => { setRootInput(e.target.value); invalidatePreview() }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (busy === null) void runPreview() } }}
            placeholder="例如 D:/我的知识库/超级AI助理"
            aria-label="知识库目录路径"
            data-nkb-root-input=""
            autoComplete="off"
            spellCheck={false}
            disabled={rootLocked || busy !== null}
          />
          <Button
            variant="outline"
            onClick={() => void runPreview()}
            disabled={busy !== null || !(rootInput.trim() || meta?.root)}
            data-nkb-preview-btn=""
            aria-label="检查知识库目录"
            icon={<IconFolderOpenRegular size={15} />}
          >
            {busy === 'preview' ? '检查中…' : '检查目录'}
          </Button>
        </div>
        {rootLocked ? (
          <p className="nkb-setup__hint">当前目录由工作台或环境变量指定：<span className="nkb-mono">{meta.root}</span>，不能在面板中修改；仍可只读检查当前目录。</p>
        ) : null}
        {error ? <Banner tone="error" role="alert" data-nkb-setup-error="">{error}</Banner> : null}
        {saved ? <Banner tone="ok" role="status">{saved}</Banner> : null}
        {preview ? (
          <div className="nkb-preview" data-nkb-preview="">
            <p className="nkb-preview__summary" data-nkb-preview-summary="">
              <span className="nkb-mono">{preview.root}</span>{' '}
              {preview.rootExists ? '已存在，将只补充缺少的目录并保留已有文件。' : '尚不存在，确认后创建。'}
            </p>
            {preview.rootExists && preview.rootIsDir === false ? (
              <Banner tone="error" role="alert">该路径已存在同名文件而不是目录，无法作为知识库根。</Banner>
            ) : null}
            <div className="nkb-preview__counts">
              <span data-nkb-count-missing=""><Chip>将创建 {counts.missing}</Chip></span>
              <span data-nkb-count-existing=""><Chip tone="ok">已存在 · 保留 {counts.existing}</Chip></span>
              <span data-nkb-count-conflict=""><Chip tone={counts.conflict > 0 ? 'danger' : 'neutral'}>冲突 {counts.conflict}</Chip></span>
            </div>
            <div className="nkb-dir-list" role="list" aria-label="将检查的 11 个一级目录">
              {dirs.map((d: any) => {
                const status = d?.status === 'existing' || d?.status === 'conflict' ? d.status : 'missing'
                return (
                  <div key={d.name} role="listitem" className={`nkb-dir ${status === 'conflict' ? 'nkb-dir--conflict' : ''}`} data-nkb-dir={d.name} data-dir-status={status}>
                    <div className="nkb-dir__copy">
                      <div className="nkb-dir__name">{d.name}</div>
                      <div className="nkb-dir__desc">{d.desc}</div>
                    </div>
                    <Chip tone={status === 'conflict' ? 'danger' : status === 'existing' ? 'ok' : 'neutral'}>
                      {status === 'conflict' ? '同名文件冲突' : status === 'existing' ? '已存在 · 保留' : '将创建'}
                    </Chip>
                  </div>
                )
              })}
            </div>
            {counts.conflict > 0 ? (
              <Banner tone="warn" role="note" data-nkb-conflict-note="">
                有 {counts.conflict} 个路径被同名文件占用：确认后会跳过这些路径，绝不覆盖或删除已有文件；如需自动创建，请先手动移走同名文件。
              </Banner>
            ) : null}
            <span className="nkb-check" data-nkb-include-templates="">
              <Checkbox
                checked={includeTemplates}
                onChange={(next) => setIncludeTemplates(next)}
                label="同时创建指南中的二级目录模板（可选，默认跳过）"
                disabled={busy !== null}
              />
            </span>
            {includeTemplates ? (
              <p className="nkb-preview__hint" data-nkb-template-hint="">
                {templateCount > 0 ? `将额外补充 ${templateCount} 个二级目录，同样只创建缺失目录，不改动已有文件。` : '将为各一级目录补充指南中的二级目录（只创建缺失目录）。'}
              </p>
            ) : null}
            <div className="nkb-setup__confirm">
              <Button
                variant="primary"
                onClick={() => void confirm()}
                disabled={busy !== null}
                loading={busy === 'confirm'}
                data-nkb-confirm-btn=""
                icon={busy === 'confirm' ? undefined : <IconCheckOutlineRegular size={15} />}
              >
                {busy === 'confirm' ? '处理中…' : mode === 'reconfigure' ? (preview.rootExists ? '切换到此目录' : '切换并进入初始化') : preview.rootExists ? '确认并连接此目录' : '确认并初始化知识库'}
              </Button>
              <span className="nkb-setup__hint">只创建缺失目录，不改写任何已有文件。</span>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  )
}

/* -------------------------------- tree view ------------------------------ */

function TreeBranch({ node, depth, currentRel, onOpenFile }: { node: TreeNode; depth: number; currentRel: string | null; onOpenFile: (rel: string) => void }) {
  const [open, setOpen] = useState(depth === 0 && (node.children?.length ?? 0) > 0)
  const files = countFiles(node)
  if (node.type === 'file') {
    return (
      <Pressable
        className="nkb-tree__file"
        aria-current={currentRel === node.rel ? 'true' : undefined}
        onClick={() => onOpenFile(node.rel)}
        title={node.rel}
        data-nkb-tree-file={node.rel}
      >
        <span className="nkb-tree__filemark" aria-hidden="true"><IconListPenOutlineRegular size={14} /></span>
        <span className="nkb-tree__filelabel">{node.name}</span>
      </Pressable>
    )
  }
  return (
    <div className="nkb-tree__group">
      <Pressable
        className="nkb-tree__row"
        aria-expanded={open}
        aria-label={`${node.name} 目录，${open ? '已展开' : '已收起'}`}
        onClick={() => setOpen((v) => !v)}
        title={node.rel || node.name}
        data-nkb-tree-dir={node.rel || node.name}
      >
        <span className="nkb-tree__chevron" aria-hidden="true">
          {open ? <IconChevronDownOutlineRegular size={13} /> : <IconChevronRightOutlineRegular size={13} />}
        </span>
        <span className="nkb-tree__folder" aria-hidden="true">
          {open ? <IconFolderOpenRegular size={15} /> : <IconFolderCloseRegular size={15} />}
        </span>
        <span className="nkb-tree__name">{node.name}</span>
        <span className="nkb-tree__count">{files || ''}</span>
      </Pressable>
      {open && node.children && node.children.length > 0 ? (
        <div className="nkb-tree__children">
          {node.children.map((child) => <TreeBranch key={child.rel} node={child} depth={depth + 1} currentRel={currentRel} onOpenFile={onOpenFile} />)}
        </div>
      ) : null}
    </div>
  )
}

/* --------------------------------- editor -------------------------------- */

type EditorPaneProps = {
  editor: EditorState | null
  saving: boolean
  busy: boolean
  readOnly: boolean
  saveError: string | null
  notice: string | null
  projectOf: any | null
  allDirs: any[]
  knownFiles?: ReadonlySet<string> | null
  openInSidebar?: (rel: string) => Promise<void>
  onOpenFile: (rel: string) => void
  onChange: (value: string) => void
  onSave: () => void
  onReload: () => void
  onDiscard: () => void
  onDelete: () => void
  onMove: (toDir: string, newName: string) => Promise<boolean>
  onSetDelivery?: () => void
  onBack: () => void
}

function EditorPane({ editor, saving, busy, readOnly, saveError, notice, projectOf, allDirs, knownFiles, openInSidebar, onOpenFile, onChange, onSave, onReload, onDiscard, onDelete, onMove, onSetDelivery, onBack }: EditorPaneProps) {
  const [editorView, setEditorView] = useState<'read' | 'edit'>('read')
  const [moveOpen, setMoveOpen] = useState(false)
  const [moveDir, setMoveDir] = useState('')
  const [moveName, setMoveName] = useState('')
  const [moving, setMoving] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [splitError, setSplitError] = useState<string | null>(null)
  const [splitBusy, setSplitBusy] = useState(false)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setEditorView('read')
    setMoveOpen(false)
    setMoving(false)
    setDeleteOpen(false)
    setSplitError(null)
    setSplitBusy(false)
    setCopyState('idle')
    if (copyTimerRef.current) { clearTimeout(copyTimerRef.current); copyTimerRef.current = null }
  }, [editor?.rel])

  useEffect(() => () => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
  }, [])

  if (!editor) {
    return (
      <div className="nkb-editor-empty" data-nkb-editor-empty="">
        <EmptyState
          icon={<IconBrowseOutlineRegular size={18} />}
          title="选择左侧文档开始阅读或编辑"
          hint="也可以直接在本地用任意编辑器修改文件，这里会自动更新。"
        />
      </div>
    )
  }
  const originalDir = editor.rel.includes('/') ? editor.rel.slice(0, editor.rel.lastIndexOf('/')) : ''
  const mode = editorModeOf(editor, readOnly)
  const canMove = mode === 'editable' && !editor.dirty
  const effectiveView = effectiveEditorView(mode, editorView)
  const updatedAt = editor.updatedAt ?? null
  const sizeText = typeof editor.size === 'number' && Number.isFinite(editor.size) ? fileSizeText(editor.size) : null
  const relParts = editor.rel.split('/')
  const copyLabel = copyState === 'copied' ? '路径已复制' : copyState === 'failed' ? '复制失败' : '复制路径'

  const openMove = () => {
    setMoveDir(originalDir)
    setMoveName(editor.rel.split('/').pop() || '')
    setMoveOpen(true)
  }
  const submitMove = async () => {
    if (moving) return
    setMoving(true)
    try {
      const ok = await onMove(moveDir, moveName)
      if (ok) setMoveOpen(false)
    } finally {
      setMoving(false)
    }
  }
  const copyPath = async () => {
    let ok = false
    try { ok = await writeClipboard(editor.rel) } catch { ok = false }
    setCopyState(ok ? 'copied' : 'failed')
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    copyTimerRef.current = setTimeout(() => {
      copyTimerRef.current = null
      setCopyState('idle')
    }, 1800)
  }
  const handleSplit = async () => {
    if (!openInSidebar || splitBusy) return
    setSplitError(null)
    setSplitBusy(true)
    try {
      await openInSidebar(editor.rel)
    } catch (e) {
      const message = e instanceof Error && e.message ? e.message : '无法在右侧栏打开阅读标签，请稍后重试。'
      setSplitError(message)
    } finally {
      setSplitBusy(false)
    }
  }
  const moveDirOptions = buildDirOptions(allDirs, moveDir)

  return (
    <div className="nkb-editor" data-nkb-editor={editor.rel} data-nkb-editor-mode={mode} data-nkb-editor-view={effectiveView}>
      <div className="nkb-editor__head">
        <div className="nkb-editor__title">
          <IconButton
            label="返回资料列表"
            icon={<IconChevronLeftOutlineRegular size={18} />}
            size="sm"
            onClick={onBack}
            data-nkb-back=""
          />
          <nav className="nkb-crumb" data-nkb-editor-path="" aria-label="文档路径" title={editor.rel}>
            {relParts.map((part, index) => (
              <span key={`${part}-${index}`} className="nkb-crumb__part">
                {index > 0 ? <span className="nkb-crumb__sep" aria-hidden="true">/</span> : null}
                <span className={index === relParts.length - 1 ? 'nkb-crumb__leaf' : 'nkb-crumb__dir'}>{part}</span>
              </span>
            ))}
          </nav>
        </div>
        <div className="nkb-editor__actions">
          {projectOf && onSetDelivery ? (
            <Button
              variant="outline"
              size="sm"
              onClick={onSetDelivery}
              disabled={busy || readOnly || editor.loading || editor.dirty}
              title={editor.dirty ? '请先保存草稿' : '设为该项目的最新交付'}
              data-nkb-set-delivery=""
            >
              设为最新交付
            </Button>
          ) : null}
          {mode === 'editable' ? (
            <Segmented<'read' | 'edit'>
              size="sm"
              ariaLabel="阅读或编辑"
              value={effectiveView}
              onChange={(value) => setEditorView(value)}
              options={[
                { value: 'read', label: <><IconEyeOutlineRegular size={14} />阅读</>, data: { 'data-nkb-edit-toggle': 'read' } },
                { value: 'edit', label: <><IconEditOutlineRegular size={14} />编辑</>, data: { 'data-nkb-edit-toggle': 'edit' } },
              ]}
            />
          ) : null}
          <IconButton
            label={copyLabel}
            icon={<IconCopyOutlineRegular size={15} />}
            size="sm"
            onClick={() => void copyPath()}
            data-nkb-copy-path=""
            data-copy-state={copyState}
          />
          {openInSidebar ? (
            <Button
              variant="outline"
              size="sm"
              icon={<IconCompareSplitOutlineRegular size={15} />}
              onClick={() => void handleSplit()}
              disabled={splitBusy || editor.loading}
              aria-label="在对话右侧分屏阅读"
              data-nkb-split=""
            >
              分屏阅读
            </Button>
          ) : null}
          <MenuButton
            tooltip="更多操作"
            icon={<IconEllipsisOutlineRegular size={16} />}
            size="sm"
            menuData={{ 'data-nkb-more-menu': '' }}
            triggerData={{ 'data-nkb-more': '' }}
            items={[
              {
                key: 'move',
                label: '移动…',
                icon: <IconFolderOpenRegular size={15} />,
                disabled: !canMove || busy || moving,
                onSelect: openMove,
                data: { 'data-nkb-open-move': '' },
              },
              {
                key: 'delete',
                label: '删除…',
                icon: <IconTrashOutlineRegular size={15} />,
                danger: true,
                disabled: !editor.editable || busy || editor.loading || readOnly,
                onSelect: () => setDeleteOpen(true),
                data: { 'data-nkb-delete': '' },
              },
            ]}
          />
        </div>
      </div>
      <div className="nkb-editor__statusline">
        {editor.loading ? <span className="nkb-status">载入中…</span>
          : editor.dirty ? <span className="nkb-status nkb-status--warn" data-nkb-dirty="">有未保存更改</span>
            : <span className="nkb-status nkb-status--ok" data-nkb-saved="">已保存</span>}
        {updatedAt ? (
          <span className="nkb-editor__metaitem">
            <IconClockOutlineRegular size={12} /> {formatTime(updatedAt)}
          </span>
        ) : null}
        {sizeText ? <span className="nkb-editor__metaitem">{sizeText}</span> : null}
        {projectOf ? <span className="nkb-editor__metaitem">属于项目：{projectOf.name}</span> : null}
      </div>
      {splitError ? (
        <Banner
          tone="error"
          role="alert"
          data-nkb-split-error=""
          action={<Button variant="ghost" size="sm" onClick={() => setSplitError(null)} data-nkb-dismiss-split-error="">关闭</Button>}
        >
          {splitError}
        </Banner>
      ) : null}
      {notice ? <Banner tone="ok" role="status" data-nkb-editor-notice="">{notice}</Banner> : null}
      {saveError ? <Banner tone="error" role="alert" data-nkb-save-error="">{saveError}</Banner> : null}
      {editor.conflict ? (
        <Banner
          tone="warn"
          role="alert"
          data-nkb-conflict=""
          action={<Button variant="outline" size="sm" onClick={onReload} data-nkb-reload-disk="">重新载入磁盘版本（放弃草稿）</Button>}
        >
          <strong>保存冲突（409）：</strong>文件已被外部修改，你的草稿仍保留在这里，未覆盖磁盘版本。
        </Banner>
      ) : null}
      {mode === 'loading' ? (
        <div className="nkb-editor__loading" role="status" aria-live="polite">
          <SkeletonRows rows={6} label="正在载入文档…" />
        </div>
      ) : mode === 'binary' ? (
        <div className="nkb-editor__notice" data-nkb-editor-notice-binary="">
          <EmptyState compact title="二进制或非文本文件" hint="已在知识库中登记，当前只读展示；请用本地应用打开原文件。" />
        </div>
      ) : mode === 'too-large' ? (
        <div className="nkb-editor__notice" data-nkb-editor-notice-too-large="">
          <EmptyState compact title="文档超过 1 MiB" hint="为避免卡顿暂不在面板内展示，可直接用本地编辑器打开。" />
        </div>
      ) : effectiveView === 'read' ? (
        <>
          <div className="nkb-editor__read">
            <MarkdownReader
              rel={editor.rel}
              content={editor.content}
              knownFiles={knownFiles}
              onOpenFile={onOpenFile}
              emptyHint="点击「编辑」开始写入内容。"
            />
            {mode === 'unsupported' ? (
              <Banner tone="info" role="status" data-nkb-editor-notice-unsupported="">此类型仅支持只读预览，不能在面板内编辑。</Banner>
            ) : null}
            {mode === 'locked' ? (
              <Banner tone="warn" role="status" data-nkb-editor-notice-locked="">当前知识库为只读模式（{meta?.lockConflict ? '另一个实例正在写入此目录' : '按只读方式连接'}），可以查看但不能保存修改。</Banner>
            ) : null}
          </div>
        </>
      ) : (
        <>
          <TextArea
            containerClassName="nkb-editor__field"
            className="nkb-editor__textarea"
            value={editor.content}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 's' || e.key === 'S')) {
                e.preventDefault()
                if (!saving && !busy && editor.dirty) onSave()
              }
            }}
            aria-label="文档内容"
            data-nkb-textarea=""
            spellCheck={false}
          />
          <div className="nkb-editor__foot">
            <span className="nkb-editor__hint">支持 Markdown / YAML Frontmatter；保存前会校验文件哈希，外部修改会产生 409 冲突而不会覆盖。Ctrl/⌘+S 保存。</span>
            <div className="nkb-editor__footactions">
              <Button variant="ghost" size="sm" onClick={onDiscard} disabled={saving || busy || !editor.dirty} data-nkb-discard="">放弃更改</Button>
              <Button variant="primary" size="sm" onClick={onSave} disabled={saving || busy || !editor.dirty} data-nkb-save="">
                {saving ? '保存中…' : '保存文档'}
              </Button>
            </div>
          </div>
        </>
      )}
      <Dialog
        open={moveOpen}
        onClose={() => { if (!moving) setMoveOpen(false) }}
        title="移动文档"
        description="移动前会再次确认；文档 ID 与引用保持不变。"
        size="md"
        footer={(
          <>
            <Button variant="outline" onClick={() => setMoveOpen(false)} disabled={moving} data-nkb-move-cancel="">取消</Button>
            <Button
              variant="primary"
              onClick={() => void submitMove()}
              loading={moving}
              disabled={moving || busy || !moveDir}
              data-nkb-move-confirm=""
            >{moving ? '移动中…' : '确认移动'}</Button>
          </>
        )}
      >
        <div className="wb-form wb-form--wide" data-nkb-move-form="">
          <Select
            variant="field"
            label="目标目录"
            ariaLabel="移动目标目录"
            value={moveDir}
            onChange={setMoveDir}
            options={moveDirOptions}
            triggerData={{ 'data-nkb-move-dir': '' }}
          />
          <Input
            label="文件名"
            aria-label="移动后的文件名"
            data-nkb-move-name=""
            value={moveName}
            onChange={(e) => setMoveName(e.target.value)}
          />
          <p className="nkb-hint">移动前会再次确认；文档 ID 与引用保持不变。</p>
        </div>
      </Dialog>
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => { setDeleteOpen(false); onDelete() }}
        title="删除文档"
        message={`确定删除「${editor.rel}」吗？文件会移入知识库回收站（.no996/trash），不会立即永久删除。`}
        confirmLabel="移入回收站"
        cancelLabel="取消"
        tone="danger"
        confirmData={{ 'data-nkb-confirm-btn': '' }}
      />
    </div>
  )
}

/* ------------------------------- main panel ------------------------------ */

function KnowledgePanel({ layout, openInSidebar, pickDirectory, openConversationPanel }: {
  layout?: any
  openInSidebar?: (rel: string) => Promise<void>
  pickDirectory?: () => Promise<string | null>
  openConversationPanel?: () => void
}) {
  const [meta, setMeta] = useState<any | null>(null)
  const [tree, setTree] = useState<TreeNode[]>([])
  const [projects, setProjects] = useState<any[]>([])
  const [skills, setSkills] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [uiMode, setUiMode] = useUiMode(uiModeStorageKey('knowledge'))
  const [tab, setTab] = useState<Tab>(() => knowledgeDefaultTab(uiMode))
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [categoryFilter, setCategoryFilter] = useState<KnowledgeCategory>('all')
  const [showSetup, setShowSetup] = useState(false)
  // Once onboarding starts (or the panel opens unconfigured), keep it mounted
  // through the in-progress and completion screens until the user enters the
  // library, even if a live /meta poll reports `initialized` a moment earlier.
  const [onboardingVisible, setOnboardingVisible] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [editor, setEditor] = useState<EditorState | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [editorNotice, setEditorNotice] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [includeArchive, setIncludeArchive] = useState(false)
  const [results, setResults] = useState<any[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [newDocDir, setNewDocDir] = useState('')
  const [newDocName, setNewDocName] = useState('')
  const [showNewDoc, setShowNewDoc] = useState(false)
  const [newFolderParent, setNewFolderParent] = useState('')
  const [newFolderName, setNewFolderName] = useState('')
  const [showNewFolder, setShowNewFolder] = useState(false)
  const [newProject, setNewProject] = useState({ name: '', category: '', owner: '', goal: '', next: '' })
  const [showNewProject, setShowNewProject] = useState(false)
  const [deliveryPick, setDeliveryPick] = useState<Record<string, string>>({})
  const [expanding, setExpanding] = useState(false)
  const [reconfiguring, setReconfiguring] = useState(false)
  const [changeLog, setChangeLog] = useState<any[]>([])
  const [changeLogReset, setChangeLogReset] = useState(false)
  const [changeLogState, setChangeLogState] = useState<ChangeLogState>('idle')
  const [syncError, setSyncError] = useState<string | null>(null)
  const [lastRefreshOkAt, setLastRefreshOkAt] = useState<string | null>(null)
  const [mobileDetail, setMobileDetail] = useState(false)
  const [focusProjectId, setFocusProjectId] = useState<string | null>(null)
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [projectCategoryFilter, setProjectCategoryFilter] = useState('全部')
  const [projectQuery, setProjectQuery] = useState('')
  const [projectSort, setProjectSort] = useState<ProjectSortMode>('pinned')
  const [starredProjects, setStarredProjects] = useState<string[]>([])
  const [skillCategoryFilter, setSkillCategoryFilter] = useState('全部')
  const [skillQuery, setSkillQuery] = useState('')
  const [recentKindFilter, setRecentKindFilter] = useState<RecentKindFilter>('all')
  const [recentQuery, setRecentQuery] = useState('')
  const [syncDetailsOpen, setSyncDetailsOpen] = useState(false)
  const [intentTick, setIntentTick] = useState(0)
  const [splitNotice, setSplitNotice] = useState<string | null>(() => takePendingSplitFeedback())
  const [splitAvailable, setSplitAvailable] = useState(() => Boolean(sidebarRuntime.service))

  const metaRef = useRef<any | null>(null)
  const revRef = useRef<number>(-1)
  const keyRef = useRef<string | null>(null)
  const genRef = useRef(0)
  const aliveRef = useRef(true)
  const reloadingRef = useRef(false)
  const reloadQueuedRef = useRef(false)
  const opControllersRef = useRef<Set<AbortController>>(new Set())
  const editorRef = useRef<EditorState | null>(null)
  const queryRef = useRef(query)
  const includeArchiveRef = useRef(includeArchive)
  const tabRef = useRef(tab)
  const newProjectRef = useRef(newProject)
  const tabStatesRef = useRef<Record<string, number>>({})
  const searchSeqRef = useRef(0)
  const resultsRef = useRef<any[] | null>(null)
  const runSearchRef = useRef<(() => Promise<void>) | null>(null)
  const openDocSeqRef = useRef(0)
  const editorSyncSeqRef = useRef(0)
  const savingRef = useRef(false)
  const busyRef = useRef(false)
  const logMapRef = useRef<Map<string, any>>(new Map())
  const userInteractedRef = useRef(false)
  const projectReturnRef = useRef<{ tab: Tab; scrollTop: number; focusSelector: string | null } | null>(null)
  const starredLibraryKeyRef = useRef('')
  editorRef.current = editor
  queryRef.current = query
  includeArchiveRef.current = includeArchive
  resultsRef.current = results
  tabRef.current = tab
  newProjectRef.current = newProject
  busyRef.current = busy

  /* ---------------------------- lifecycle basics --------------------------- */

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      genRef.current += 1
      for (const ctrl of opControllersRef.current) { try { ctrl.abort() } catch { /* ignore */ } }
      opControllersRef.current.clear()
    }
  }, [])

  useEffect(() => {
    const sync = () => setSplitAvailable(Boolean(sidebarRuntime.service))
    sync()
    sidebarRuntime.listeners.add(sync)
    return () => { sidebarRuntime.listeners.delete(sync) }
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => { if (aliveRef.current) setNotice(null) }, 4500)
    return () => clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    if (!editorNotice) return
    const timer = setTimeout(() => { if (aliveRef.current) setEditorNotice(null) }, 4500)
    return () => clearTimeout(timer)
  }, [editorNotice])

  const editorDirty = Boolean(editor?.dirty)
  useEffect(() => {
    if (!editorDirty || typeof window === 'undefined') return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
      return ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [editorDirty])

  /* --------------------------- library reset helper ------------------------ */

  const resetForLibrarySwitch = useCallback(() => {
    genRef.current += 1
    for (const ctrl of opControllersRef.current) { try { ctrl.abort() } catch { /* ignore */ } }
    opControllersRef.current.clear()
    revRef.current = -1
    logMapRef.current = new Map()
    searchSeqRef.current += 1
    openDocSeqRef.current += 1
    editorSyncSeqRef.current += 1
    setTree([])
    setProjects([])
    setSkills([])
    setEditor(null)
    setResults(null)
    setChangeLog([])
    setChangeLogReset(false)
    setChangeLogState('idle')
    setCategoryFilter('all')
    setShowSetup(false)
    setError(null)
    setNotice(null)
    setSaveError(null)
    setEditorNotice(null)
    setSyncError(null)
    setReconfiguring(false)
    setSettingsOpen(false)
    setShowNewDoc(false)
    setShowNewFolder(false)
    setNewFolderParent('')
    setNewFolderName('')
    setShowNewProject(false)
    setSearching(false)
    setBusy(false)
    setSaving(false)
    setExpanding(false)
    setDeliveryPick({})
    setQuery('')
    setIncludeArchive(false)
    setMobileDetail(false)
    setFocusProjectId(null)
    setNewDocDir('')
    setNewDocName('')
  }, [])

  /* ------------------------------ change log ------------------------------- */

  const mergeChanges = useCallback((incoming: any[]) => {
    const merged = mergeChangeLog(logMapRef.current, incoming)
    if (merged) setChangeLog(merged)
  }, [])

  const fetchChangeHistory = useCallback(async (gen: number) => {
    if (aliveRef.current && gen === genRef.current) {
      setChangeLogState((prev) => (prev === 'ready' ? prev : 'loading'))
    }
    try {
      const res = await api('/changes?since=0&wait=0&all=1', { timeoutMs: 15000 })
      if (!aliveRef.current || gen !== genRef.current) return
      const changes = Array.isArray(res?.changes) ? res.changes : []
      if (changes.length > 0) mergeChanges(changes)
      const resetEmpty = Boolean(res?.reset) && changes.length === 0
      setChangeLogReset(resetEmpty)
      setChangeLogState('ready')
      if (resetEmpty && logMapRef.current.size === 0) {
        const rev = typeof res?.revision === 'number' ? res.revision : revRef.current
        if (rev > 0) {
          try {
            const back = await api(`/changes?since=${Math.max(0, rev - 1)}&wait=0`, { timeoutMs: 15000 })
            if (aliveRef.current && gen === genRef.current && Array.isArray(back?.changes)) mergeChanges(back.changes)
          } catch { /* history is auxiliary */ }
        }
      }
    } catch {
      /* history is auxiliary; the live loop still works */
      if (aliveRef.current && gen === genRef.current) setChangeLogState('error')
    }
  }, [mergeChanges])

  /* --------------------------- silent editor refresh ----------------------- */

  const refreshEditorFromDisk = useCallback(async (gen: number) => {
    const cur = editorRef.current
    if (!cur || cur.loading || cur.dirty) return
    if (cur.binary || cur.tooLarge || !cur.editable) return
    const seq = ++editorSyncSeqRef.current
    try {
      const doc = await api('/document/read', { method: 'POST', body: { rel: cur.rel } })
      if (!aliveRef.current || gen !== genRef.current || seq !== editorSyncSeqRef.current) return
      const now = editorRef.current
      if (!now || now.rel !== cur.rel || now.dirty) return
      setEditor(editorStateFromDoc(doc, cur.rel))
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== editorSyncSeqRef.current) return
      if (errorStatus(e) === 404) {
        const now = editorRef.current
        if (now && now.rel === cur.rel && !now.dirty) {
          setEditor(null)
          setEditorNotice('当前打开的文档已在外部删除，已关闭编辑区。')
        }
      }
    }
  }, [])

  /* ------------------------------- full load ------------------------------- */

  const doReload = useCallback(async () => {
    const gen = genRef.current
    let fetched: [any, any, any, any]
    try {
      fetched = await Promise.all([
        api('/meta', { timeoutMs: 12000 }),
        api('/tree', { timeoutMs: 15000 }),
        api('/projects', { timeoutMs: 15000 }),
        api('/skills', { timeoutMs: 15000 }),
      ])
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current) return
      if (isAbortError(e)) return
      const msg = describeWorkbenchError(e)
      setSyncError(msg)
      if (metaRef.current === null) { setLoadError(msg); setLoading(false) }
      else setLoadError(msg)
      return
    }
    if (!aliveRef.current || gen !== genRef.current) return
    const [m, t, p, s] = fetched
    const key = libKeyOf(m)
    if (keyRef.current !== null && key !== keyRef.current) {
      resetForLibrarySwitch()
      keyRef.current = key
    } else {
      keyRef.current = key
    }
    if (!aliveRef.current) return
    const activeGen = genRef.current
    metaRef.current = m
    setMeta(m)
    setLoading(false)
    setLoadError(null)
    setSyncError(null)
    setLastRefreshOkAt(new Date().toISOString())
    if (m && m.configured && m.initialized) {
      setTree(Array.isArray(t?.children) ? t.children : [])
      setProjects(Array.isArray(p?.projects) ? p.projects : [])
      setSkills(Array.isArray(s?.skills) ? s.skills : [])
      revRef.current = typeof m.revision === 'number' ? m.revision : 0
      void fetchChangeHistory(activeGen)
      void refreshEditorFromDisk(activeGen)
      // Keep an already-open search result list consistent with newly indexed
      // content: external file edits bump the revision and land here.
      if (resultsRef.current !== null && queryRef.current.trim()) void runSearchRef.current?.()
    } else {
      revRef.current = -1
      setTree([])
      setProjects([])
      setSkills([])
    }
  }, [fetchChangeHistory, refreshEditorFromDisk, resetForLibrarySwitch])

  const reloadAll = useCallback(async function reloadAllFn(_reason?: string): Promise<void> {
    if (!aliveRef.current) return
    if (reloadingRef.current) { reloadQueuedRef.current = true; return }
    reloadingRef.current = true
    try {
      await doReload()
    } finally {
      reloadingRef.current = false
      if (reloadQueuedRef.current && aliveRef.current) {
        reloadQueuedRef.current = false
        void reloadAllFn('queued')
      } else {
        reloadQueuedRef.current = false
      }
    }
  }, [doReload])

  const mergeStatus = useCallback((res: any) => {
    const prev = metaRef.current
    if (!prev || !res || typeof res !== 'object') return
    const next: any = { ...prev }
    let changed = false
    for (const k of ['lastScanAt', 'lastChangeAt', 'watcher', 'missingRoot', 'initialized'] as const) {
      if (res[k] !== undefined && next[k] !== res[k]) { next[k] = res[k]; changed = true }
    }
    if (changed) {
      metaRef.current = next
      setMeta(next)
    }
  }, [])

  const applyMeta = useCallback((m: any) => {
    if (!aliveRef.current || !m || typeof m !== 'object') return
    const prev = metaRef.current
    const nextKey = libKeyOf(m)
    const prevKey = keyRef.current
    const switched = prevKey !== null && nextKey !== prevKey
    const first = prevKey === null
    if (switched) resetForLibrarySwitch()
    keyRef.current = nextKey
    metaRef.current = m
    let same = false
    try { same = Boolean(prev) && JSON.stringify(prev) === JSON.stringify(m) } catch { same = false }
    if (!same || switched) setMeta(m)
    setLoading(false)
    setLoadError(null)
    setSyncError(null)
    const usable = Boolean(m.configured && m.initialized)
    if (!usable) {
      const hadLibrary = Boolean(prev && prev.configured && prev.initialized)
      if (switched || first || hadLibrary) {
        if (hadLibrary) {
          genRef.current += 1
          logMapRef.current = new Map()
          setChangeLog([]); setChangeLogReset(false)
          setChangeLogState('idle')
          setCategoryFilter('all')
          setShowSetup(false)
        }
        setSettingsOpen(false)
        revRef.current = -1
        setTree([]); setProjects([]); setSkills([]); setEditor(null); setResults(null)
      }
      return
    }
    if (switched || first || revRef.current !== m.revision) {
      void reloadAll(switched ? 'switch' : first ? 'init' : 'revision')
    }
  }, [reloadAll, resetForLibrarySwitch])

  /* ------------------------------- initial load ---------------------------- */

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const m = await api('/meta', { timeoutMs: 12000 })
        if (!aliveRef.current || cancelled) return
        applyMeta(m)
      } catch (e) {
        if (!aliveRef.current || cancelled) return
        setLoadError(describeWorkbenchError(e))
        setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [applyMeta])

  /* --------------------- auto refresh: long poll + meta -------------------- */

  const ready = Boolean(meta && meta.configured && meta.initialized)
  const readyKey = ready && meta ? libKeyOf(meta) : 'none'

  useEffect(() => {
    if (!ready) return
    let cancelled = false
    let longController: AbortController | null = null
    let metaTimer: ReturnType<typeof setTimeout> | null = null
    let sleepTimer: ReturnType<typeof setTimeout> | null = null
    let waking: (() => void) | null = null

    const isHidden = () => typeof document !== 'undefined' && document.visibilityState === 'hidden'
    const sleep = (ms: number) => new Promise<void>((resolve) => {
      waking = resolve
      sleepTimer = setTimeout(() => { waking = null; sleepTimer = null; resolve() }, ms)
    })
    const wake = () => {
      if (waking) { const w = waking; waking = null; w() }
      if (sleepTimer) { clearTimeout(sleepTimer); sleepTimer = null }
    }

    const longPoll = async () => {
      while (!cancelled && aliveRef.current) {
        if (isHidden()) { await sleep(2000); continue }
        const since = revRef.current >= 0 ? revRef.current : 0
        const ctrl = new AbortController()
        longController = ctrl
        const started = Date.now()
        try {
          const res = await api(`/changes?since=${encodeURIComponent(String(since))}&wait=${LONG_POLL_WAIT_MS}`, { signal: ctrl.signal, timeoutMs: LONG_POLL_TIMEOUT_MS })
          if (cancelled || !aliveRef.current) break
          if (!res || typeof res !== 'object') { await sleep(1800); continue }
          if (Array.isArray(res.changes) && res.changes.length > 0) mergeChanges(res.changes)
          const respRev = typeof res.revision === 'number' ? res.revision : since
          if (res.reset === true || respRev !== since) {
            await reloadAll('changes')
          } else {
            mergeStatus(res)
          }
          if (Date.now() - started < 800) await sleep(1600)
        } catch (e) {
          if (cancelled || !aliveRef.current) break
          if (isAbortError(e)) { await sleep(250); continue }
          await sleep(2000)
        } finally {
          if (longController === ctrl) longController = null
        }
      }
    }

    const metaTick = async () => {
      if (cancelled || !aliveRef.current) return
      try {
        const m = await api('/meta', { timeoutMs: 12000 })
        if (cancelled || !aliveRef.current) return
        applyMeta(m)
      } catch (e) {
        if (cancelled || !aliveRef.current) return
        if (!isAbortError(e)) {
          const msg = describeWorkbenchError(e)
          setSyncError(msg)
          setLoadError(msg)
        }
      }
      if (!cancelled && aliveRef.current) {
        metaTimer = setTimeout(() => { void metaTick() }, isHidden() ? HIDDEN_POLL_MS : POLL_MS)
      }
    }

    const onVisibility = () => {
      if (cancelled) return
      if (isHidden()) {
        wake()
        try { longController?.abort() } catch { /* ignore */ }
      } else {
        wake()
        try { longController?.abort() } catch { /* ignore */ }
        void reloadAll('visible')
      }
    }

    void longPoll()
    metaTimer = setTimeout(() => { void metaTick() }, POLL_MS)
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      wake()
      if (metaTimer) clearTimeout(metaTimer)
      if (sleepTimer) clearTimeout(sleepTimer)
      try { longController?.abort() } catch { /* ignore */ }
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [ready, readyKey, reloadAll, applyMeta, mergeChanges, mergeStatus])

  /* ------------------------------ open / editor ---------------------------- */

  const openDoc = useCallback(async (rel: string) => {
    if (!rel) return
    const cur = editorRef.current
    if (cur && cur.rel === rel && !cur.loading) {
      setTab('library'); setMobileDetail(true); setError(null)
      return
    }
    if (cur && cur.dirty && cur.rel !== rel) {
      if (typeof window !== 'undefined' && !window.confirm('当前文档有未保存更改，切换到其他文档将丢失草稿。继续吗？')) return
    }
    const gen = genRef.current
    const seq = ++openDocSeqRef.current
    userInteractedRef.current = true
    setSelectedProjectId(null)
    setSettingsOpen(false)
    setTab('library')
    setMobileDetail(true)
    setError(null)
    setNotice(null)
    setSaveError(null)
    setEditorNotice(null)
    setEditor({ rel, content: '', saved: '', hash: '', editable: false, dirty: false, loading: true, binary: false, tooLarge: false, conflict: false, size: null, updatedAt: null })
    try {
      const doc = await api('/document/read', { method: 'POST', body: { rel } })
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return
      setEditor(editorStateFromDoc(doc, rel))
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return
      if (isAbortError(e)) return
      setEditor(null)
      setError(describeWorkbenchError(e))
    }
  }, [])

  const reloadDoc = useCallback(async () => {
    const cur = editorRef.current
    if (!cur) return
    const gen = genRef.current
    const seq = ++openDocSeqRef.current
    setSaveError(null)
    setError(null)
    try {
      const doc = await api('/document/read', { method: 'POST', body: { rel: cur.rel } })
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return
      setEditor(editorStateFromDoc(doc, cur.rel))
      setEditorNotice('已重新载入磁盘版本。')
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return
      if (isAbortError(e)) return
      if (errorStatus(e) === 404 || errorCodeOf(e) === 'DOCUMENT_NOT_FOUND') {
        setEditor(null)
        setError('文档已不存在（可能已被移动或删除）。')
      } else {
        setError(describeWorkbenchError(e))
      }
    }
  }, [])

  const handleOpFailure = useCallback((e: unknown) => {
    if (isAbortError(e)) return
    setError(describeWorkbenchError(e))
    if (errorStatus(e) === 423 || errorCodeOf(e) === 'LIBRARY_LOCKED') void reloadAll('lock')
  }, [reloadAll])

  const saveDoc = useCallback(async () => {
    const cur = editorRef.current
    if (!cur || !cur.dirty || savingRef.current) return
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setSaveError(`当前知识库为只读模式（${metaRef.current?.lockConflict ? '另一个实例正在写入此目录' : '按只读方式连接'}），无法保存。`)
      return
    }
    savingRef.current = true
    setSaving(true)
    setSaveError(null)
    setEditorNotice(null)
    const gen = genRef.current
    try {
      const res = await api('/document/save', { method: 'POST', body: { rel: cur.rel, content: cur.content, expectedHash: cur.hash } })
      if (!aliveRef.current || gen !== genRef.current) return
      const now = editorRef.current
      if (!now || now.rel !== cur.rel) return
      const stillSame = now.content === cur.content
      setEditor({
        ...now,
        saved: cur.content,
        hash: res?.hash ?? now.hash,
        dirty: !stillSame,
        conflict: false,
        size: typeof res?.size === 'number' ? res.size : now.size,
        updatedAt: isoFromMtime(res?.mtimeMs) ?? now.updatedAt,
      })
      setEditorNotice('已保存。目录、搜索、总控台与会话右栏将自动更新。')
      setNotice('已保存。目录、搜索与总控台已自动更新。')
      // The Host has already incremented revision synchronously; reload immediately
      // (using the returned revision as the freshness signal).
      const returnedRevision = typeof res?.revision === 'number' ? res.revision : null
      if (returnedRevision !== null) {
        revRef.current = Math.max(revRef.current, returnedRevision)
      }
      await reloadAll('write')
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current) return
      if (isAbortError(e)) return
      const code = errorCodeOf(e)
      const status = errorStatus(e)
      if (status === 409 || code === 'HASH_CONFLICT' || code === 'DOCUMENT_MISSING' || code === 'CONFLICT') {
        const now = editorRef.current
        if (now && now.rel === cur.rel) setEditor({ ...now, conflict: true })
        if (code === 'DOCUMENT_MISSING') {
          setSaveError('保存冲突（409）：文档已在外部被删除或移动。你的草稿仍保留在这里，请重新载入或另存为新文档。')
        } else {
          setSaveError('保存冲突（409）：文件已被外部修改，你的草稿仍保留在这里，未覆盖磁盘版本。请重新载入磁盘版本后手动合并。')
        }
      } else {
        setSaveError(describeWorkbenchError(e))
        if (status === 423 || code === 'LIBRARY_LOCKED') void reloadAll('lock')
      }
    } finally {
      savingRef.current = false
      if (aliveRef.current) setSaving(false)
    }
  }, [reloadAll])

  /* ------------------------------- operations ------------------------------ */

  const createDoc = useCallback(async () => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法新建文档。'); return }
    const name = newDocName.trim()
    if (!name) { setError('请填写新文档文件名。'); return }
    if (busyRef.current) return
    setBusy(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      const res = await api('/document/create', { method: 'POST', body: { dir: newDocDir, name } })
      if (!aliveRef.current || gen !== genRef.current) return
      setShowNewDoc(false)
      setNewDocName('')
      setNotice('已创建文档。')
      await reloadAll('create')
      if (res?.rel) await openDoc(res.rel)
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [newDocDir, newDocName, reloadAll, openDoc, handleOpFailure])

  /**
   * Controlled empty folder creation inside the bound library. The Host
   * validates the relative parent/name, refuses readonly/locked libraries and
   * never overwrites an existing path; the tree is refreshed right after.
   */
  const createFolder = useCallback(async () => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法新建文件夹。'); return }
    const name = newFolderName.trim()
    if (!name) { setError('请填写新文件夹名称。'); return }
    if (busyRef.current) return
    setBusy(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      const res = await api('/folder/create', { method: 'POST', body: { parent: newFolderParent, name } })
      if (!aliveRef.current || gen !== genRef.current) return
      setShowNewFolder(false)
      setNewFolderName('')
      setNotice(`已创建文件夹：${res?.rel || name}`)
      await reloadAll('folder-create')
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [newFolderParent, newFolderName, reloadAll, handleOpFailure])

  const openNewFolderDialog = useCallback(() => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法新建文件夹。'); return }
    const cur = editorRef.current
    const currentDir = cur?.rel && cur.rel.includes('/') ? cur.rel.slice(0, cur.rel.lastIndexOf('/')) : ''
    setNewFolderParent(currentDir)
    setNewFolderName('')
    setError(null)
    setNotice(null)
    setShowNewFolder(true)
  }, [])

  const moveDoc = useCallback(async (rel: string, toDir: string, newName?: string): Promise<boolean> => {
    const cur = editorRef.current
    if (cur && cur.dirty) { setError('请先保存或放弃未保存更改，再移动文档。'); return false }
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法移动文档。'); return false }
    const dir = toDir.trim()
    const name = (newName ?? '').trim()
    if (!dir) { setError('请选择目标目录。'); return false }
    const finalName = name || rel.split('/').pop() || ''
    if (!finalName) { setError('请填写新文件名。'); return false }
    const target = `${dir.replace(/\/+$/, '')}/${finalName}`
    if (target === rel) { setError('目标位置与当前位置相同。'); return false }
    setBusy(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      const res = await api('/document/move', { method: 'POST', body: { rel, toDir: dir, newName: finalName } })
      if (!aliveRef.current || gen !== genRef.current) return false
      await reloadAll('move')
      if (res?.rel) await openDoc(res.rel)
      setNotice('已移动文档，ID 与引用保持不变。')
      return true
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
      return false
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [reloadAll, openDoc, handleOpFailure])

  const deleteDoc = useCallback(async (rel: string) => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法删除文档。'); return }
    if (busyRef.current) return
    setBusy(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      await api('/document/delete', { method: 'POST', body: { rel, confirm: true } })
      if (!aliveRef.current || gen !== genRef.current) return
      openDocSeqRef.current += 1
      setEditor(null)
      setSaveError(null)
      setEditorNotice(null)
      setMobileDetail(false)
      await reloadAll('delete')
      setNotice('文档已移入知识库回收站。')
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [reloadAll, handleOpFailure])

  const createProject = useCallback(async () => {
    const np = newProjectRef.current
    const name = np.name.trim()
    if (!name) { setError('请填写项目名称。'); return }
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法创建项目。'); return }
    if (busyRef.current) return
    setBusy(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      const res = await api('/project/create', { method: 'POST', body: { name, category: np.category.trim(), owner: np.owner.trim(), goal: np.goal.trim(), next: np.next.trim() } })
      if (!aliveRef.current || gen !== genRef.current) return
      setNewProject({ name: '', category: '', owner: '', goal: '', next: '' })
      setShowNewProject(false)
      await reloadAll('project-create')
      setTab('projects')
      setMobileDetail(false)
      setNotice(`已创建项目「${res?.project?.name ?? name}」，已生成 8 个标准子目录并更新 00 项目索引。`)
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [reloadAll, handleOpFailure])

  const setDelivery = useCallback(async (projectId: string, rel: string) => {
    if (!projectId || !rel) return
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法设置最新交付。'); return }
    if (busyRef.current) return
    setBusy(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      await api('/delivery/set', { method: 'POST', body: { projectId, rel } })
      if (!aliveRef.current || gen !== genRef.current) return
      setDeliveryPick((prev) => { const next = { ...prev }; delete next[projectId]; return next })
      await reloadAll('delivery-set')
      setNotice('已设为最新交付，总控台与项目索引同步更新。')
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [reloadAll, handleOpFailure])

  const runSearch = useCallback(async (includeOverride?: boolean, queryOverride?: string) => {
    const q = (queryOverride ?? queryRef.current).trim()
    const include = includeOverride ?? includeArchiveRef.current
    if (!q) { setResults(null); return }
    const gen = genRef.current
    const seq = ++searchSeqRef.current
    setSearching(true); setError(null)
    try {
      const res = await api('/search', { method: 'POST', body: { query: q, limit: 30, includeArchive: include } })
      if (!aliveRef.current || gen !== genRef.current || seq !== searchSeqRef.current) return
      setResults(Array.isArray(res?.results) ? res.results : [])
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== searchSeqRef.current) return
      if (!isAbortError(e)) handleOpFailure(e)
    } finally {
      if (aliveRef.current && seq === searchSeqRef.current) setSearching(false)
    }
  }, [handleOpFailure])
  runSearchRef.current = async () => { await runSearch() }

  const syncNow = useCallback(async () => {
    if (busyRef.current) return
    setBusy(true); setError(null); setNotice(null); setSyncError(null)
    const gen = genRef.current
    try {
      const res = await api('/sync', { method: 'POST', body: {}, timeoutMs: 30000 })
      if (!aliveRef.current || gen !== genRef.current) return
      await reloadAll('sync')
      const rev = res?.revision ?? metaRef.current?.revision
      setNotice(`已重新检查知识库${typeof rev === 'number' ? `（当前修订 r${rev}）` : ''}。`)
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) {
        const msg = describeWorkbenchError(e)
        setError(msg)
        setSyncError(msg)
        if (errorStatus(e) === 423 || errorCodeOf(e) === 'LIBRARY_LOCKED') void reloadAll('lock')
      }
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [reloadAll])

  const expandSubdirs = useCallback(async () => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) { setError('当前知识库为只读模式，无法补充目录模板。'); return }
    if (expanding) return
    if (typeof window !== 'undefined' && !window.confirm('将为 11 个一级目录补充指南中的二级目录模板。只创建缺少的目录，不会改动已有文件。继续吗？')) return
    setExpanding(true); setError(null); setNotice(null)
    const gen = genRef.current
    try {
      const res = await api('/bootstrap/confirm', { method: 'POST', body: { includeTemplates: true }, timeoutMs: 30000 })
      if (!aliveRef.current || gen !== genRef.current) return
      await reloadAll('expand-templates')
      const created = Array.isArray(res?.created) ? res.created.length : 0
      setNotice(`已补充二级目录模板（新建 ${created} 个路径）。`)
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e)
    } finally {
      if (aliveRef.current) setExpanding(false)
    }
  }, [expanding, reloadAll, handleOpFailure])

  const handleSetupDone = useCallback(async (result: any) => {
    const created = Array.isArray(result?.created) ? result.created.length : 0
    const conflicts = Array.isArray(result?.conflicts) ? result.conflicts.length : 0
    setReconfiguring(false)
    setSettingsOpen(false)
    setShowSetup(false)
    setSelectedProjectId(null)
    setTab(knowledgeDefaultTab(uiMode))
    setCategoryFilter('all')
    await reloadAll('bootstrap')
    if (result && result.created === undefined) {
      setNotice('已切换知识库位置。')
    } else {
      setNotice(`初始化完成：新建 ${created} 个路径${conflicts ? `，跳过 ${conflicts} 个冲突路径` : ''}。`)
    }
  }, [reloadAll, uiMode])

  const switchTab = useCallback((next: Tab): boolean => {
    setSettingsOpen(false)
    if (next === tabRef.current) return true
    if (next !== 'library' && editorRef.current?.dirty) {
      if (typeof window !== 'undefined' && !window.confirm('当前文档有未保存更改。切换页签后草稿仍保留在编辑区，但不会自动保存。继续吗？')) return false
    }
    userInteractedRef.current = true
    setSelectedProjectId(null)
    if (next === 'library') setMobileDetail(false)
    setTab(next)
    setError(null)
    return true
  }, [])

  /* ------------------------------- intent ---------------------------------- */

  useEffect(() => {
    const onIntent = () => setIntentTick((t) => t + 1)
    const unsubscribe = subscribeKnowledgeIntent(onIntent)
    onIntent()
    return unsubscribe
  }, [])

  useEffect(() => {
    if (!meta || !meta.configured || !meta.initialized) return
    const intent = takePendingIntent()
    if (!intent) return
    setReconfiguring(false)
    setSettingsOpen(false)
    setShowSetup(false)
    setCategoryFilter('all')
    if (intent.projectId) setFocusProjectId(intent.projectId)
    if (intent.tab) {
      setSelectedProjectId(null)
      setTab(intent.tab)
      setMobileDetail(false)
    }
    if (intent.docRel) {
      void openDoc(intent.docRel)
    } else if (intent.projectId) {
      projectReturnRef.current = { tab: 'projects', scrollTop: 0, focusSelector: null }
      setTab('projects')
      setSelectedProjectId(intent.projectId)
      setMobileDetail(false)
    } else if (!intent.tab && !userInteractedRef.current) {
      setSelectedProjectId(null)
      setTab(knowledgeDefaultTab(uiMode))
      setMobileDetail(false)
    }
  }, [intentTick, meta?.configured, meta?.initialized, meta?.root, meta?.libraryId, openDoc, uiMode])

  useEffect(() => {
    if (tab !== 'projects' || selectedProjectId || !focusProjectId || typeof document === 'undefined') return
    const target = Array.from(document.querySelectorAll('[data-nkb-project-id]')).find((el) => el.getAttribute('data-nkb-project-id') === focusProjectId) as HTMLElement | undefined
    if (!target) return
    try { target.scrollIntoView({ block: 'center' }) } catch { /* ignore */ }
    try { target.focus({ preventScroll: true }) } catch { /* ignore */ }
  }, [tab, focusProjectId, projects, selectedProjectId])

  /* -------------------------------- derived -------------------------------- */

  const allFiles = useMemo(() => walkFiles(tree), [tree])
  const allDirs = useMemo(() => walkDirs(tree), [tree])
  const allFileRels = useMemo(() => new Set(allFiles.map((f: any) => String(f.rel))), [allFiles])
  const homeDoc = useMemo(() => allFiles.find((f) => f.rel === '00-总控台/README.md') ?? allFiles.find((f) => f.rel.startsWith('00-总控台/') && f.kind === 'document') ?? null, [allFiles])
  const projectOf = editor ? projects.find((p: any) => editor.rel.startsWith(`${p.rel}/`)) ?? null : null
  const offline = panelOffline(meta)
  const readOnly = panelReadOnly(meta)
  const emptyLibrary = panelEmptyLibrary(meta, tree)
  const scanError = meta?.lastScanError || null
  const overviewModel = useMemo(
    () => buildKnowledgeOverview({ meta, tree, projects, changeLog, changeLogState }),
    [meta, tree, projects, changeLog, changeLogState],
  )
  const filteredTree = useMemo(() => filterKnowledgeTree(tree, categoryFilter), [tree, categoryFilter])
  const visibleResults = useMemo(() => {
    if (results === null) return null
    return filterSearchResultsByCategory(results, categoryFilter, knowledgeCategoryOfRel)
  }, [results, categoryFilter])

  const panelState = derivePanelState(meta, loading)

  useEffect(() => {
    if (panelState === 'unconfigured' || panelState === 'uninitialized') setOnboardingVisible(true)
  }, [panelState])

  // Starred projects are a per-library browser preference (never session pins).
  const libraryKey = libraryKeyOfMeta(meta)
  useEffect(() => {
    const key = libraryKeyOfMeta(metaRef.current)
    starredLibraryKeyRef.current = key
    let starred: string[] = []
    try {
      starred = parseStarredProjects(typeof window === 'undefined' ? null : window.localStorage.getItem(starredStorageKey(key)))
    } catch { starred = [] }
    setStarredProjects(starred)
    setSelectedProjectId(null)
    projectReturnRef.current = null
  }, [libraryKey])

  useEffect(() => {
    if (projectCategoryFilter !== '全部' && !projectCategories(projects).includes(projectCategoryFilter)) {
      setProjectCategoryFilter('全部')
    }
  }, [projects, projectCategoryFilter])

  useEffect(() => {
    if (skillCategoryFilter !== '全部' && !skillCategories(skills).includes(skillCategoryFilter)) {
      setSkillCategoryFilter('全部')
    }
  }, [skills, skillCategoryFilter])

  const tabDefs: Array<{ id: Tab; label: string }> = [
    ...KNOWLEDGE_TAB_DEFS,
  ]

  const reconfigureAllowed = canReconfigureRoot(meta) && !readOnly

  /* --------------------------- overview navigation -------------------------- */

  const panelRoot = () => (typeof document === 'undefined' ? null : document.querySelector('[data-workbench-knowledge-panel]'))

  const drawPanelBodyScrollEl = () => {
    if (typeof document === 'undefined') return null
    const root = document.querySelector('[data-workbench-knowledge-panel]')
    return (root?.querySelector('.wb-page__body') as HTMLElement | null) ?? (root as HTMLElement | null)
  }

  const openProjectDetail = (projectId: string, sourceTab: Tab, focusSelector?: string | null) => {
    if (!projectId) return
    const scrollEl = drawPanelBodyScrollEl()
    projectReturnRef.current = {
      tab: sourceTab,
      scrollTop: scrollEl?.scrollTop ?? 0,
      focusSelector: focusSelector ?? null,
    }
    userInteractedRef.current = true
    setError(null)
    setNotice(null)
    setSettingsOpen(false)
    if (sourceTab !== 'projects' && !switchTab('projects')) return
    setFocusProjectId(projectId)
    setSelectedProjectId(projectId)
    setMobileDetail(false)
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        const el = drawPanelBodyScrollEl()
        if (el) el.scrollTop = 0
      }, 0)
    }
  }

  const closeProjectDetail = useCallback(() => {
    const saved = projectReturnRef.current
    setSelectedProjectId(null)
    if (!saved) return
    if (saved.tab !== 'projects') setTab(saved.tab)
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        const scrollEl = drawPanelBodyScrollEl()
        if (scrollEl) scrollEl.scrollTop = saved.scrollTop
        if (saved.focusSelector) {
          try {
            const target = document.querySelector(saved.focusSelector) as HTMLElement | null
            target?.focus({ preventScroll: true })
          } catch { /* best effort */ }
        }
      }, 0)
    }
  }, [])

  const toggleProjectStar = (projectId: string) => {
    const key = starredStorageKey(starredLibraryKeyRef.current || libraryKeyOfMeta(metaRef.current))
    setStarredProjects((prev) => {
      const next = toggleStarredProject(prev, projectId)
      try { window.localStorage.setItem(key, JSON.stringify(next)) } catch { /* preference only */ }
      return next
    })
  }

  const clearLibrarySearch = () => {
    searchSeqRef.current += 1
    setQuery('')
    setResults(null)
    setSearching(false)
  }

  const openEntry = (key: KnowledgeCategory) => {
    setError(null)
    setNotice(null)
    setSettingsOpen(false)
    clearLibrarySearch()
    setMobileDetail(false)
    setReconfiguring(false)
    if (key === 'all' || key === 'corpus' || key === 'styles') {
      setCategoryFilter(key)
      setTab('library')
    } else if (key === 'projects') {
      setCategoryFilter('all')
      setTab('projects')
    } else {
      setCategoryFilter('all')
      setTab('recent')
    }
  }

  const openAddMaterial = () => {
    if (readOnly || offline) return
    setError(null)
    setNotice(null)
    setSettingsOpen(false)
    clearLibrarySearch()
    setCategoryFilter('all')
    setTab('library')
    setMobileDetail(false)
    setShowNewDoc(true)
  }

  const openSearchMaterial = () => {
    setError(null)
    setNotice(null)
    setSettingsOpen(false)
    clearLibrarySearch()
    setCategoryFilter('all')
    setTab('library')
    setMobileDetail(false)
    setTimeout(() => {
      const root = panelRoot()
      const target = root?.querySelector('[data-nkb-search-input]') as HTMLElement | null
      if (target) {
        try { target.focus({ preventScroll: true }) } catch { /* best effort */ }
      }
    }, 0)
  }

  const openHome = () => {
    setError(null)
    setNotice(null)
    setSettingsOpen(false)
    setCategoryFilter('all')
    setTab('home')
    setMobileDetail(false)
  }

  const openSkills = () => {
    setError(null)
    setNotice(null)
    setSettingsOpen(false)
    setCategoryFilter('all')
    setTab('skills')
    setMobileDetail(false)
  }

  const openSettings = () => {
    setError(null)
    setNotice(null)
    setSettingsOpen(true)
  }

  const closeSettings = () => {
    setSettingsOpen(false)
    setTimeout(() => {
      const root = panelRoot()
      const target = (root?.querySelector('[data-nkb-open-settings]') ?? root?.querySelector('[data-nkb-status-menu]')) as HTMLElement | null
      if (!target) return
      try { target.focus({ preventScroll: true }) } catch { /* best effort */ }
    }, 0)
  }

  const openProjectFromHome = (projectId: string) => {
    openProjectDetail(projectId, 'home', `[data-nkb-home-open-project="${projectId}"]`)
  }

  const openLibraryFromSettings = () => {
    setError(null)
    setNotice(null)
    setMobileDetail(false)
    switchTab('library')
  }

  const startReconfigureFromSettings = () => {
    if (!reconfigureAllowed) return
    if (editorRef.current?.dirty && typeof window !== 'undefined' && !window.confirm('当前文档有未保存更改，重新配置知识库位置将离开当前文档。继续吗？')) return
    setSettingsOpen(false)
    setNotice(null)
    setError(null)
    setReconfiguring(true)
  }

  const closeSetupLanding = () => {
    setShowSetup(false)
    setTimeout(() => {
      const root = panelRoot()
      if (!root) return
      const target = (root.querySelector('[data-nkb-action="setup-root"]') ?? root.querySelector('[data-nkb-reconfigure]')) as HTMLElement | null
      if (target) {
        try {
          target.focus({ preventScroll: true })
        } catch {
          // Focus restoration is best effort.
        }
      }
    }, 0)
  }

  const handleRootKeyDown = (event: any) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    const target = event.target as HTMLElement | null
    if (target && typeof target.closest === 'function' && target.closest('.wb-menu, .wb-select__menu, [role="dialog"]')) return
    if (showSetup) {
      event.preventDefault()
      closeSetupLanding()
      return
    }
    if (panelState !== 'ready') return
    if (settingsOpen) {
      event.preventDefault()
      closeSettings()
      return
    }
    if (editorRef.current) {
      if (editorRef.current.dirty) return
      event.preventDefault()
      setEditor(null)
      setSaveError(null)
      setEditorNotice(null)
      return
    }
    if (selectedProjectId && !showNewProject) {
      event.preventDefault()
      closeProjectDetail()
      return
    }
    if (tabRef.current !== 'home') {
      event.preventDefault()
      switchTab('home')
    }
  }

  useEffect(() => {
    if (!showSetup) return
    const timer = setTimeout(() => {
      const root = panelRoot()
      if (!root) return
      const target = (root.querySelector('[data-nkb-root-input]') ?? root.querySelector('[data-nkb-setup-cancel]')) as HTMLElement | null
      if (target) {
        try {
          target.focus({ preventScroll: true })
        } catch {
          // Focus restoration is best effort.
        }
      }
    }, 0)
    return () => clearTimeout(timer)
  }, [showSetup])

  /* --------------------------------- render -------------------------------- */

  const rootAttrs: any = {
    'data-workbench-knowledge-panel': '',
    'data-nkb-state': panelState,
    'data-nkb-offline': offline ? 'true' : 'false',
    'data-nkb-readonly': readOnly ? 'true' : 'false',
    'data-nkb-empty': emptyLibrary ? 'true' : 'false',
    'data-nkb-revision': meta && typeof meta.revision === 'number' ? String(meta.revision) : '',
    'data-nkb-reconfiguring': reconfiguring ? 'true' : 'false',
    'data-nkb-ui-mode': uiMode,
    'data-nkb-settings-open': settingsOpen ? 'true' : 'false',
    'data-nkb-screen': panelState === 'ready' ? 'workspace' : panelState,
    'data-nkb-category': categoryFilter,
    onKeyDown: handleRootKeyDown,
  }

  const headerStatus = knowledgeHeaderStatus(meta || {}, uiMode)
  const headerStatusTone = headerStatus.tone === 'ok' ? 'nkb-status--ok' : 'nkb-status--warn'
  const homeView = knowledgeHomeView(uiMode)
  const showSettings = panelState === 'ready' && settingsOpen && !showSetup && !reconfiguring
  const showTabs = panelState === 'ready' && !showSetup && !reconfiguring && !settingsOpen
  const headerTabs = tabDefs.map((t) => ({
    key: t.id,
    label: t.label,
    data: {
      'data-nkb-tab': t.id,
      id: `nkb-tab-${t.id}`,
      'aria-controls': `nkb-panel-${t.id}`,
    },
  }))

  const headerStatusLabel = readOnly ? '只读' : headerStatus.label
  const headerActions = panelState === 'ready' && !showSetup && !reconfiguring && !showSettings ? (
    <>
      {uiMode === 'developer' ? (
        <Button
          variant="outline"
          className="nkb-sync-btn"
          icon={<IconRefreshOutlineRegular size={15} />}
          onClick={() => void syncNow()}
          disabled={busy}
          aria-label="立即同步知识库"
          data-nkb-sync=""
        >
          <span className="nkb-sync-btn__label">{busy ? '同步中…' : '立即同步'}</span>
        </Button>
      ) : null}
      <MenuButton
        variant="ghost"
        size="sm"
        tooltip="知识库状态与操作"
        triggerData={{ 'data-nkb-status-menu': '', 'data-nkb-watcher': headerStatus.watcher }}
        menuData={{ 'data-nkb-status-menu-panel': '' }}
        label={(
          <span className={`nkb-status nkb-status--header ${headerStatusTone}`.trim()} data-nkb-watcher={headerStatus.watcher}>
            <span className="nkb-status__text">{headerStatusLabel}</span>
            <IconChevronDownOutlineRegular size={13} />
          </span>
        )}
        items={[
          {
            key: 'settings',
            label: '知识库设置',
            icon: <IconSettingsOutlineRegular size={15} />,
            data: { 'data-nkb-open-settings': '' },
            onSelect: () => openSettings(),
          },
          {
            key: 'new-project',
            label: '新建项目',
            icon: <IconPlusOutlineRegular size={15} />,
            disabled: readOnly,
            data: { 'data-nkb-project-new-menu': '' },
            onSelect: () => {
              setError(null)
              if (switchTab('projects')) setShowNewProject(true)
            },
          },
          {
            key: 'add-material',
            label: '添加资料',
            icon: <IconPlusOutlineRegular size={15} />,
            disabled: readOnly || offline,
            data: { 'data-nkb-action': 'add-material' },
            onSelect: () => openAddMaterial(),
          },
        ]}
      />
    </>
  ) : null

  const pageHeader = (
    <PageHeader
      title="知识库"
      back={showSettings ? { label: '返回知识库', onClick: closeSettings, data: { 'data-nkb-settings-back': '' } } : undefined}
      tabs={showTabs ? headerTabs : undefined}
      activeTab={tab}
      onTabChange={(next) => {
        if (switchTab(next as Tab)) {
          setShowSetup(false)
          setReconfiguring(false)
          setMobileDetail(false)
          setSettingsOpen(false)
        }
      }}
      tabsLabel="知识库导航"
      actions={showSettings ? undefined : headerActions}
    />
  )

  const banners = (
    <div className="nkb-banners">
      {loadError ? (
        <Banner
          tone="error"
          role="alert"
          data-nkb-banner="load-error"
          action={<Button variant="ghost" size="sm" onClick={() => void reloadAll('retry')} data-nkb-retry="">重试</Button>}
        >{loadError}</Banner>
      ) : null}
      {offline ? (
        <Banner tone="warn" role="status" data-nkb-banner="offline">
          知识库根目录暂时离线（{meta.root}）。本地视图保留、不会删除任何资料；恢复后会自动补齐索引。
        </Banner>
      ) : null}
      {readOnly ? (
        <Banner tone="warn" role="status" data-nkb-banner="readonly">
          {meta?.lockConflict
            ? `只读模式：另一个知识库实例正在写入此目录${meta.lockConflict.pid ? `（PID ${meta.lockConflict.pid}）` : ''}，保存 / 新建 / 移动 / 删除 / 项目创建 / 交付设置 / 会话绑定修改已停用。`
            : '只读模式：当前知识库按只读方式连接，不会修改原目录中的文件；编辑 / 新建 / 移动 / 删除 / 项目创建 / 交付设置已停用，仍可阅读、搜索并在对话中调用。'}
        </Banner>
      ) : null}
      {scanError ? (
        <Banner tone="warn" role="status" data-nkb-banner="scan-error">自动扫描失败：{scanError}。可到「最近更新」查看并重试。</Banner>
      ) : null}
      {error && !showNewProject ? (
        <Banner
          tone="error"
          role="alert"
          data-nkb-banner="error"
          action={<Button variant="ghost" size="sm" onClick={() => setError(null)} aria-label="关闭错误提示" data-nkb-dismiss-error="">关闭</Button>}
        >{error}</Banner>
      ) : null}
      {notice ? <Banner tone="ok" role="status" aria-live="polite" data-nkb-banner="notice">{notice}</Banner> : null}
      {splitNotice ? (
        <Banner
          tone="warn"
          role="status"
          data-nkb-banner="split"
          action={<Button variant="ghost" size="sm" onClick={() => setSplitNotice(null)} data-nkb-dismiss-split="">关闭</Button>}
        >{splitNotice}</Banner>
      ) : null}
    </div>
  )

  const shellClass = 'nkb-root'

  /* ------------------------------- home tab -------------------------------- */

  const renderHome = () => (
    <>
      <KnowledgeOverview
        model={overviewModel}
        banner={null}
        empty={emptyLibrary}
        readOnly={readOnly}
        offline={offline}
        onAddMaterial={openAddMaterial}
        onSearch={openSearchMaterial}
        onOpenEntry={openEntry}
        onOpenHome={openHome}
        onOpenSkills={openSkills}
      />

      {homeView.showGuideNote ? (
        <section className="nkb-panel nkb-home-section" data-nkb-home-guide="">
          <div className="nkb-panel__head">
            <h2 className="wb-section-title">总控台说明</h2>
            <span className="nkb-status nkb-status--ok">数据来自本地索引</span>
          </div>
          {homeDoc ? (
            <div className="nkb-home-doc">
              <span className="nkb-mono nkb-home-doc__path" title={homeDoc.rel}>{homeDoc.rel}</span>
              <Button variant="outline" size="sm" onClick={() => void openDoc(homeDoc.rel)} data-nkb-open-home-doc="">打开总控台说明</Button>
            </div>
          ) : (
            <div className="nkb-home-doc">
              <span className="nkb-muted">还没有总控台说明</span>
              <Button
                variant="primary"
                size="sm"
                icon={<IconPlusOutlineRegular size={15} />}
                disabled={readOnly || busy}
                data-nkb-create-home=""
                onClick={async () => {
                  if (readOnly) return
                  setError(null)
                  try {
                    const content = ['---', 'title: 总控台', '---', '', '# 总控台', '', '## 目标', '', '待补充', '', '## 负责人', '', '待补充', '', '## 下一步', '', '待补充', ''].join('\n')
                    const res = await api('/document/create', { method: 'POST', body: { dir: '00-总控台', name: 'README.md', content } })
                    await reloadAll('create-home')
                    if (res?.rel) await openDoc(res.rel)
                  } catch (e) { handleOpFailure(e) }
                }}
              >创建总控台说明</Button>
            </div>
          )}
          <p className="nkb-panel__note">
            最近同步：{formatTime(meta.lastScanAt)} · {meta.lastChangeAt ? `最近变更 ${formatTime(meta.lastChangeAt)}` : '暂无外部变更'} · 本地自动刷新（长轮询 + 2.5 秒兜底）
          </p>
        </section>
      ) : null}

      <section className="nkb-home-projects" data-nkb-home-projects="">
        <div className="nkb-section-head">
          <h2 className="wb-section-title">项目目标与最新交付</h2>
          <Button variant="ghost" size="sm" onClick={() => switchTab('projects')} data-nkb-go-projects="">查看全部项目 ›</Button>
        </div>
        {projects.length === 0 ? (
          <div className="nkb-panel" data-nkb-home-projects-empty="">
            <EmptyState
              compact
              title="还没有项目"
              hint="创建项目后，这里会显示项目目标与最新交付。"
              action={<Button variant="outline" size="sm" onClick={() => switchTab('projects')} data-nkb-home-projects-empty-go="">前往业务项目</Button>}
            />
          </div>
        ) : (
          <div data-nkb-home-project-list="">
            <div className="nkb-home-project-head" aria-hidden="true">
              <span>项目</span>
              <span>当前目标</span>
              <span>最新交付</span>
              <span />
            </div>
            {topProjects(projects, starredProjects, 5).map((p: any) => {
              const dState = deliveryStateOf(p)
              return (
                <Pressable
                  key={p.id}
                  className="nkb-home-project-line"
                  onClick={() => openProjectFromHome(p.id)}
                  data-nkb-project-card={p.id}
                  data-nkb-home-open-project={p.id}
                  aria-label={`查看项目 ${projectDisplayName(p)}`}
                >
                  <span className="nkb-home-project-line__name">{projectDisplayName(p)}</span>
                  <span className="nkb-home-project-line__goal" data-nkb-field="goal">{p.goal || '待补充'}</span>
                  <span
                    className={dState === 'exists' ? 'nkb-home-project-line__delivery' : dState === 'missing' ? 'nkb-home-project-line__delivery nkb-home-project-line__delivery--missing' : 'nkb-home-project-line__delivery nkb-home-project-line__delivery--none'}
                    data-nkb-field="delivery"
                    data-nkb-delivery-state={dState}
                    data-nkb-delivery-missing={dState === 'missing' ? '' : undefined}
                    data-nkb-delivery-none={dState === 'none' ? '' : undefined}
                  >{deliveryLabelOf(p)}</span>
                  <span className="nkb-home-project-line__arrow" aria-hidden="true">›</span>
                </Pressable>
              )
            })}
          </div>
        )}
      </section>

      {homeView.showBoards ? (
        <section className="nkb-home-boards" data-nkb-home-boards="">
          <div className="nkb-section-head">
            <h2 className="wb-section-title">11 大知识板块</h2>
            {!readOnly ? (
              <Button variant="ghost" size="sm" onClick={() => void expandSubdirs()} disabled={expanding || busy} data-nkb-expand-templates="">{expanding ? '补充中…' : '补充二级目录模板'}</Button>
            ) : null}
          </div>
          <div className="nkb-board-grid">
            {(meta.template ?? []).map((d: any) => (
              <Pressable
                key={d.name}
                className="nkb-board"
                onClick={() => { setNewDocDir(d.name); setTab('library'); setMobileDetail(false); setShowNewDoc(true) }}
                data-nkb-board={d.name}
              >
                <span className="nkb-board__name">{d.name}</span>
                <span className="nkb-board__desc">{d.desc}</span>
              </Pressable>
            ))}
          </div>
        </section>
      ) : null}
    </>
  )

  /* ------------------------------ library tab ------------------------------ */

  const newDocDirOptions = buildDirOptions(allDirs, newDocDir)

  const renderLibrary = () => (
    <>
      <div className={`nkb-library nkb-tabpanel--fill ${mobileDetail ? 'nkb-library--detail' : ''}`.trim()} data-nkb-view={mobileDetail ? 'detail' : 'list'}>
        {categoryFilter !== 'all' ? (
          <div className="nkb-category-bar" data-nkb-category-bar={categoryFilter} role="status">
            <span className="nkb-category-bar__text">
              正在查看「{knowledgeCategoryLabel(categoryFilter)}」：按知识库一级目录归类
              <span className="nkb-category-bar__hint">，未匹配此分类的资料保留在全部资料</span>
            </span>
            <Button variant="outline" size="sm" onClick={() => setCategoryFilter('all')} data-nkb-clear-category="">
              查看全部资料
            </Button>
          </div>
        ) : null}
        <div className="nkb-library__split">
          <aside className="nkb-panel nkb-library__side" aria-label="知识库目录" data-nkb-tree="">
            <div className="nkb-library__sidehead">
              <SearchField
                value={query}
                onChange={(value) => setQuery(value)}
                onSubmit={() => void runSearch()}
                placeholder="搜索文档或文件夹"
                ariaLabel="搜索知识库"
                size="sm"
                fullWidth
                inputData={{ 'data-nkb-search-input': '' }}
              />
              <IconButton
                label={showNewDoc ? '关闭新建文档' : '新建文档'}
                icon={<IconPlusOutlineRegular size={16} />}
                variant="outline"
                size="sm"
                onClick={() => setShowNewDoc((v) => !v)}
                disabled={readOnly}
                aria-expanded={showNewDoc}
                data-nkb-toggle-new-doc=""
              />
              <IconButton
                label={showNewFolder ? '关闭新建文件夹' : '新建文件夹'}
                icon={<IconFolderOpenRegular size={16} />}
                variant="outline"
                size="sm"
                onClick={() => {
                  if (showNewFolder) setShowNewFolder(false)
                  else openNewFolderDialog()
                }}
                disabled={readOnly}
                aria-expanded={showNewFolder}
                title={readOnly ? '只读知识库不能新建文件夹' : '在当前知识库内新建空文件夹'}
                data-nkb-toggle-new-folder=""
              />
            </div>
            <div className="nkb-library__tools">
              <Button
                variant="outline"
                size="sm"
                icon={<IconSearchOutlineRegular size={14} />}
                onClick={() => void runSearch()}
                disabled={searching || !query.trim()}
                data-nkb-search-btn=""
              >{searching ? '搜索中…' : '搜索'}</Button>
              <span className="nkb-check" data-nkb-search-include-archive="" data-nkb-include-archive="">
                <Checkbox
                  checked={includeArchive}
                  onChange={(next) => {
                    setIncludeArchive(next)
                    if (queryRef.current.trim() && results !== null) void runSearch(next)
                  }}
                  label="包含归档"
                />
              </span>
              {results !== null ? (
                <Button variant="ghost" size="sm" onClick={() => clearLibrarySearch()} data-nkb-search-clear="">清除</Button>
              ) : null}
            </div>
            {includeArchive ? <p className="nkb-search__hint" data-nkb-archive-hint="">已显式包含「10-历史归档」；日常检索默认不命中归档资料。</p> : null}
            <div className="nkb-library__tree">
              {results !== null ? (
                <div className="nkb-search-results" data-nkb-search-results="">
                  <div className="nkb-library__resultshead">
                    <span>
                      搜索结果 · {(visibleResults ?? results).length}
                      {categoryFilter !== 'all' ? `（当前分类：${knowledgeCategoryLabel(categoryFilter)}）` : ''}
                      {includeArchive ? '（含历史归档）' : ''}
                    </span>
                  </div>
                  {(visibleResults ?? results).length === 0 ? (
                    categoryFilter !== 'all' && results.length > 0 ? (
                      <div data-nkb-category-search-empty="">
                        <EmptyState
                          compact
                          title={`「${knowledgeCategoryLabel(categoryFilter)}」分类内没有匹配的文档`}
                          hint={`其他分类有 ${results.length} 条结果。`}
                          action={<Button variant="outline" size="sm" onClick={() => setCategoryFilter('all')} data-nkb-search-all-categories="">在全部资料中查看</Button>}
                        />
                      </div>
                    ) : (
                      <EmptyState compact title="没有匹配的文档" hint="换个关键词，或调整「包含归档」后再试。" />
                    )
                  ) : (
                    <div className="nkb-results">
                      {(visibleResults ?? results).map((r: any) => (
                        <Pressable key={r.rel} className="nkb-result" onClick={() => void openDoc(r.rel)} data-nkb-search-result={r.rel}>
                          <span className="nkb-result__title">{r.title} <span className="nkb-result__rel">{r.rel}</span></span>
                          <span className="nkb-result__excerpt">{r.excerpt}</span>
                        </Pressable>
                      ))}
                    </div>
                  )}
                </div>
              ) : filteredTree.length === 0 ? (
                tree.length === 0 ? (
                  <EmptyState compact title="知识库为空" hint="可新建文档或到本地放入文件。" />
                ) : (
                  <div data-nkb-category-empty="">
                    <EmptyState
                      compact
                      title={`「${knowledgeCategoryLabel(categoryFilter)}」分类下暂无资料`}
                      action={<Button variant="outline" size="sm" onClick={() => setCategoryFilter('all')} data-nkb-clear-category-empty="">查看全部资料</Button>}
                    />
                  </div>
                )
              ) : (
                <div className="nkb-tree" role="tree" aria-label="目录树">
                  {filteredTree.map((node) => (
                    <TreeBranch
                      key={node.rel || node.name}
                      node={node}
                      depth={0}
                      currentRel={editor?.rel ?? null}
                      onOpenFile={(rel) => void openDoc(rel)}
                    />
                  ))}
                </div>
              )}
            </div>
          </aside>
          <section className="nkb-panel nkb-library__main" data-nkb-detail="">
            <EditorPane
              editor={editor}
              saving={saving}
              busy={busy}
              readOnly={readOnly}
              saveError={saveError}
              notice={editorNotice}
              projectOf={projectOf}
              allDirs={allDirs}
              knownFiles={allFileRels}
              openInSidebar={splitAvailable ? openInSidebar : undefined}
              onOpenFile={(rel) => { void openDoc(rel) }}
              onChange={(value) => setEditor((cur) => cur ? { ...cur, content: value, dirty: value !== cur.saved } : cur)}
              onSave={() => void saveDoc()}
              onReload={() => void reloadDoc()}
              onDiscard={() => {
                const cur = editorRef.current
                if (!cur) return
                if (cur.dirty && typeof window !== 'undefined' && !window.confirm('放弃未保存的更改并重新载入磁盘版本？')) return
                void reloadDoc()
              }}
              onDelete={() => { if (editor) void deleteDoc(editor.rel) }}
              onMove={(toDir, newName) => editor ? moveDoc(editor.rel, toDir, newName) : Promise.resolve(false)}
              onSetDelivery={projectOf ? () => { if (editor) void setDelivery(projectOf.id, editor.rel) } : undefined}
              onBack={() => setMobileDetail(false)}
            />
          </section>
        </div>
      </div>
      <Dialog
        open={showNewDoc && !readOnly}
        onClose={() => { if (!busy) setShowNewDoc(false) }}
        title="新建文档"
        description="在知识库内新建一份 Markdown 文档，创建后立即打开。"
        size="md"
        footer={(
          <>
            <Button variant="outline" onClick={() => setShowNewDoc(false)} disabled={busy} data-nkb-new-doc-cancel="">取消</Button>
            <Button
              variant="primary"
              onClick={() => void createDoc()}
              disabled={busy || !newDocName.trim()}
              loading={busy}
              icon={<IconPlusOutlineRegular size={15} />}
              data-nkb-new-doc-create=""
            >创建并打开</Button>
          </>
        )}
      >
        <div className="wb-form wb-form--wide" data-nkb-new-doc="">
          <Select
            variant="field"
            label="位置"
            ariaLabel="新文档位置"
            value={newDocDir}
            onChange={setNewDocDir}
            options={newDocDirOptions}
            triggerData={{ 'data-nkb-new-doc-dir': '' }}
            disabled={busy}
          />
          <Input
            label="文件名"
            placeholder="文件名，例如 部署决策.md"
            aria-label="新文档文件名"
            data-nkb-new-doc-name=""
            value={newDocName}
            onChange={(e) => setNewDocName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void createDoc() } }}
            disabled={busy}
            autoComplete="off"
            spellCheck={false}
          />
        </div>
      </Dialog>
      <Dialog
        open={showNewFolder && !readOnly}
        onClose={() => { if (!busy) setShowNewFolder(false) }}
        title="新建文件夹"
        description="在当前知识库内新建一个空文件夹，随后可在「新建文档」或「移动文档」中选择它。"
        size="md"
        footer={(
          <>
            <Button variant="outline" onClick={() => setShowNewFolder(false)} disabled={busy} data-nkb-new-folder-cancel="">取消</Button>
            <Button
              variant="primary"
              onClick={() => void createFolder()}
              disabled={busy || !newFolderName.trim()}
              loading={busy}
              icon={<IconPlusOutlineRegular size={15} />}
              data-nkb-new-folder-create=""
            >创建文件夹</Button>
          </>
        )}
      >
        <div className="wb-form wb-form--wide" data-nkb-new-folder="">
          <Select
            variant="field"
            label="所在位置"
            ariaLabel="新文件夹所在位置"
            value={newFolderParent}
            onChange={setNewFolderParent}
            options={buildDirOptions(allDirs, newFolderParent)}
            triggerData={{ 'data-nkb-new-folder-parent': '' }}
            disabled={busy}
          />
          <Input
            label="文件夹名称"
            placeholder="文件夹名称，例如 人设模板"
            aria-label="新文件夹名称"
            data-nkb-new-folder-name=""
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void createFolder() } }}
            disabled={busy}
            autoComplete="off"
            spellCheck={false}
          />
        </div>
      </Dialog>
    </>
  )

  /* ------------------------------ projects tab ----------------------------- */

  const renderProjects = () => {
    const categories = projectCategories(projects)
    const docNamesByProject: Record<string, string[]> = {}
    for (const p of projects) {
      docNamesByProject[String(p.id)] = allFiles
        .filter((f: any) => String(f.rel).startsWith(`${p.rel}/`))
        .map((f: any) => fileNameOfRel(f.rel))
    }
    const hallProjects = sortProjects(
      filterProjects(projects, projectCategoryFilter, projectQuery, docNamesByProject),
      starredProjects,
      projectSort,
    )
    const detailProject = selectedProjectId ? (projects.find((p: any) => p.id === selectedProjectId) ?? null) : null
    const fmtHistoryDate = (value: any): string => {
      const text = String(value ?? '').trim()
      const match = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text)
      return match ? `${Number(match[2])}月${Number(match[3])}日` : text
    }

    const renderProjectDetail = (p: any) => {
      if (!p) {
        return (
          <div className="nkb-project-detail" data-nkb-project-detail="">
            <Pressable className="nkb-project-back" onClick={closeProjectDetail} data-nkb-project-back="">← 返回项目大厅</Pressable>
            <EmptyState compact title="项目已不存在" hint="该项目可能已从知识库中移除，返回后可刷新查看。 " action={<Button variant="outline" size="sm" onClick={closeProjectDetail} data-nkb-project-back-empty="">返回项目大厅</Button>} />
          </div>
        )
      }
      const sourceTab = projectReturnRef.current?.tab ?? 'projects'
      const backLabel = sourceTab === 'recent' ? '← 返回最近更新' : sourceTab === 'home' ? '← 返回总控台' : '← 返回项目大厅'
      const statusLabel = projectStatusLabel(p.status)
      const startedAt = p.startedAt || p.createdAt
      const updatedAt = projectUpdatedAt(p)
      const explicitHistory = (Array.isArray(p.history) ? p.history : [])
        .filter((h: any) => h && typeof h.text === 'string' && h.text.trim())
        .map((h: any) => ({ date: fmtHistoryDate(h.date), text: String(h.text) }))
      const fallbackHistory = projectHistoryFromChanges(p, changeLog)
      const history = explicitHistory.length > 0 ? explicitHistory : fallbackHistory
      const historyNote = explicitHistory.length === 0 && fallbackHistory.length > 0 ? '根据文件变更记录整理' : ''
      const materials = allFiles.filter((f: any) => String(f.rel).startsWith(`${p.rel}/02-项目资料/`) && f.kind === 'document')
      const projectDocs = allFiles.filter((f: any) => String(f.rel).startsWith(`${p.rel}/`))
      const picked = deliveryPick[p.id] ?? ''
      const drafts: any[] = Array.isArray(p.drafts) ? p.drafts : []
      const doingText = String(p.doing || p.currentProgress || '').trim()
      const background = String(p.background || p.description || '').trim()
      const dState = deliveryStateOf(p)
      return (
        <div className="nkb-project-detail" data-nkb-project-detail="" data-nkb-project-id={p.id}>
          <Pressable className="nkb-project-back" onClick={closeProjectDetail} data-nkb-project-back="">{backLabel}</Pressable>
          <div className="nkb-project-detail__head">
            <h2 className="nkb-project-detail__name" tabIndex={-1}>{projectDisplayName(p)}</h2>
            {statusLabel ? <span className="nkb-project-detail__status"><span className="nkb-project-detail__dot" aria-hidden="true" />{statusLabel}</span> : null}
          </div>
          {p.goal ? <p className="nkb-project-detail__goal">{p.goal}</p> : null}
          <div className="nkb-project-detail__meta">
            <span>{projectCategory(p)}</span>
            {p.owner ? <span>负责人　{p.owner}</span> : null}
            {startedAt ? <span>启动于 {formatDayLabel(startedAt) || formatTime(startedAt)}</span> : null}
            {updatedAt ? <span>{formatRelativeDateTime(updatedAt)} 更新</span> : null}
          </div>

          <section className="nkb-project-focus" data-nkb-project-progress="">
            <h3>当前进展</h3>
            {p.completed || doingText || p.next ? (
              <dl>
                {p.completed ? <><dt>已完成</dt><dd>{p.completed}</dd></> : null}
                {doingText ? <><dt className="is-doing">正在做</dt><dd className="is-doing">{doingText}</dd></> : null}
                {p.next ? <><dt>下一步</dt><dd>{p.next}</dd></> : null}
              </dl>
            ) : (
              <p className="nkb-muted">尚未记录进展，可在项目说明中补充。</p>
            )}
          </section>

          <div className="nkb-project-detail__grid">
            <section className="nkb-project-history">
              <h3>项目历程</h3>
              {historyNote ? <p className="nkb-project-history__note">{historyNote}</p> : null}
              {history.length > 0 ? (
                <div className="nkb-project-history__list">
                  {history.map((h: any, i: number) => (
                    <div key={i} className="nkb-project-history__row">
                      <time>{h.date}</time>
                      <p>{h.text}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="nkb-muted">暂无项目历程。</p>
              )}
            </section>
            <div className="nkb-project-detail__side">
              <section className="nkb-project-delivery">
                <h3>最新交付</h3>
                {dState === 'exists' ? (
                  <Pressable className="nkb-project-delivery__link" onClick={() => void openDoc(p.delivery.rel)} data-nkb-project-delivery={p.id} data-nkb-open-delivery={p.delivery.rel}>
                    <span className="nkb-project-delivery__name">{deliveryLabelOf(p)} ↗</span>
                  </Pressable>
                ) : dState === 'missing' ? (
                  <p className="nkb-status nkb-status--warn" data-nkb-delivery-missing="">原交付文件已不存在</p>
                ) : (
                  <p className="nkb-muted" data-nkb-delivery-none="">尚未指定交付文件</p>
                )}
              </section>
              <section className="nkb-project-background">
                <h3>项目背景</h3>
                {background ? <p>{background}</p> : <p className="nkb-muted">暂无背景说明。</p>}
              </section>
            </div>
          </div>

          <section className="nkb-project-materials">
            <h3>项目资料</h3>
            {materials.length > 0 ? (
              <div className="nkb-project-materials__list">
                {materials.map((f: any) => (
                  <Pressable key={f.rel} className="nkb-project-material" onClick={() => void openDoc(f.rel)} data-nkb-project-material={f.rel}>
                    <span className="nkb-project-material__name">{fileNameOfRel(f.rel) || String(f.rel).split('/').pop()}</span>
                  </Pressable>
                ))}
              </div>
            ) : (
              <p className="nkb-muted">暂无项目资料。</p>
            )}
          </section>

          <section className="nkb-project-manage" data-nkb-project-manage="">
            <h3>项目管理</h3>
            <div className="nkb-row">
              <Button variant="outline" size="sm" onClick={() => void openDoc(`${p.rel}/00-项目说明/README.md`)} data-nkb-edit-project-doc={p.id}>编辑项目说明</Button>
            </div>
            <div className="nkb-delivery-row">
              <Select
                ariaLabel={`为 ${projectDisplayName(p)} 选择交付文件`}
                value={picked}
                onChange={(value) => setDeliveryPick({ ...deliveryPick, [p.id]: value })}
                options={projectDocs.map((d: any) => ({ value: String(d.rel), label: String(d.rel).slice(String(p.rel).length + 1) }))}
                placeholder={projectDocs.length === 0 ? '项目内暂无可选文档' : '选择项目内文件…'}
                triggerData={{ 'data-nkb-delivery-select': p.id }}
                disabled={readOnly || projectDocs.length === 0}
                size="sm"
              />
              <Button
                variant="outline"
                size="sm"
                disabled={busy || readOnly || !picked}
                onClick={() => void setDelivery(p.id, picked)}
                data-nkb-set-delivery={p.id}
              >设为最新交付</Button>
            </div>
            {drafts.length > 0 ? (
              <div className="nkb-drafts" data-nkb-drafts={p.id} role="note">
                <div className="nkb-drafts__title">待定草稿 {drafts.length} 个（仅提示，不自动替换最新交付）</div>
                <div className="nkb-row">
                  {drafts.slice(0, 10).map((d: any) => (
                    <Pressable key={d.rel} className="wb-link nkb-draft-link" onClick={() => void openDoc(d.rel)} data-nkb-draft={d.rel} title={d.rel}>
                      {d.name || String(d.rel).split('/').pop()} · {formatTime(d.updatedAt)}
                    </Pressable>
                  ))}
                </div>
              </div>
            ) : null}
          </section>
        </div>
      )
    }

    const newProjectDialog = (
      <Dialog
        open={showNewProject && !readOnly}
        onClose={() => { if (!busy) setShowNewProject(false) }}
        title="新建项目"
        description="创建在 04-业务项目 下，自动生成 8 个标准子目录并登记到项目索引。"
        size="lg"
        footer={(
          <>
            <Button variant="outline" onClick={() => setShowNewProject(false)} disabled={busy} data-nkb-project-cancel="">取消</Button>
            <Button
              variant="primary"
              onClick={() => void createProject()}
              disabled={busy || readOnly || !newProject.name.trim()}
              loading={busy}
              icon={<IconPlusOutlineRegular size={15} />}
              data-nkb-project-create=""
            >创建项目（8 个子目录）</Button>
          </>
        )}
      >
        <div className="wb-form wb-form--wide" data-nkb-new-project="">
          {error ? <Banner tone="error" role="alert" data-nkb-project-error="">{error}</Banner> : null}
          <Input
            label="项目名称（必填）"
            placeholder="项目名称"
            aria-label="项目名称"
            data-nkb-project-name=""
            value={newProject.name}
            onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
            disabled={readOnly}
            autoComplete="off"
          />
          <div className="wb-form-row">
            <Input
              label="业务分类"
              placeholder="业务分类，例如 06-技术与研发（可空）"
              aria-label="业务分类"
              data-nkb-project-category=""
              value={newProject.category}
              onChange={(e) => setNewProject({ ...newProject, category: e.target.value })}
              disabled={readOnly}
              autoComplete="off"
            />
            <Input
              label="负责人"
              placeholder="负责人（可空）"
              aria-label="负责人"
              data-nkb-project-owner=""
              value={newProject.owner}
              onChange={(e) => setNewProject({ ...newProject, owner: e.target.value })}
              disabled={readOnly}
              autoComplete="off"
            />
          </div>
          <Input
            label="目标"
            placeholder="目标（可空）"
            aria-label="项目目标"
            data-nkb-project-goal=""
            value={newProject.goal}
            onChange={(e) => setNewProject({ ...newProject, goal: e.target.value })}
            disabled={readOnly}
            autoComplete="off"
          />
          <Input
            label="下一步"
            placeholder="下一步（可空）"
            aria-label="下一步"
            data-nkb-project-next=""
            value={newProject.next}
            onChange={(e) => setNewProject({ ...newProject, next: e.target.value })}
            disabled={readOnly}
            autoComplete="off"
          />
          <details className="nkb-details">
            <summary>查看 8 个项目子目录</summary>
            <ul className="nkb-plain-list">
              {(meta.projectSubdirs ?? []).map((name: string) => <li key={name}>{name}</li>)}
            </ul>
          </details>
        </div>
      </Dialog>
    )

    if (selectedProjectId) {
      return (
        <div className="nkb-projects-wrap">
          {renderProjectDetail(detailProject)}
          {newProjectDialog}
        </div>
      )
    }

    return (
      <div className="nkb-projects-wrap">
        <div className="nkb-project-hall-head">
          <h2 className="nkb-tab-title">项目大厅</h2>
          <span className="nkb-project-count" data-nkb-project-count="">{hallProjects.length} 个项目</span>
        </div>
        <div className="nkb-project-tools">
          <div className="nkb-project-filters" role="group" aria-label="项目分类筛选">
            {categories.map((c) => (
              <Pressable
                key={c}
                className={`nkb-project-filter ${projectCategoryFilter === c ? 'is-active' : ''}`.trim()}
                aria-pressed={projectCategoryFilter === c}
                onClick={() => setProjectCategoryFilter(c)}
                data-nkb-project-category-filter={c}
              >{c}</Pressable>
            ))}
          </div>
          <div className="nkb-project-tools__right">
            <SearchField
              value={projectQuery}
              onChange={(value) => setProjectQuery(value)}
              placeholder="搜索项目、进展或交付物"
              ariaLabel="搜索项目"
              size="sm"
              inputData={{ 'data-nkb-project-search': '' }}
            />
            <Select
              ariaLabel="项目排序"
              value={projectSort}
              onChange={(value) => setProjectSort(value as ProjectSortMode)}
              options={[
                { value: 'pinned', label: '常用优先' },
                { value: 'recent', label: '最近更新' },
                { value: 'name', label: '名称排序' },
              ]}
              triggerData={{ 'data-nkb-project-sort': '' }}
              size="sm"
            />
            <Button
              variant="primary"
              size="sm"
              icon={<IconPlusOutlineRegular size={15} />}
              onClick={() => { setError(null); setShowNewProject(true) }}
              disabled={readOnly}
              data-nkb-project-new=""
            >新建项目</Button>
          </div>
        </div>
        {projects.length === 0 ? (
          <div className="nkb-panel" data-nkb-projects-empty="">
            <EmptyState
              icon={<IconFolderOpenRegular size={18} />}
              title="还没有业务项目"
              hint="用模板创建第一个项目，会自动生成 8 个标准子目录并登记项目索引。"
              action={<Button variant="primary" size="sm" icon={<IconPlusOutlineRegular size={15} />} onClick={() => { setError(null); setShowNewProject(true) }} disabled={readOnly} data-nkb-projects-empty-create="">新建项目</Button>}
            />
          </div>
        ) : hallProjects.length === 0 ? (
          <div className="nkb-project-nomatch" data-nkb-projects-nomatch="">
            <p className="nkb-muted">没有匹配的项目。</p>
            <Button variant="ghost" size="sm" onClick={() => { setProjectCategoryFilter('全部'); setProjectQuery('') }} data-nkb-project-clear-filter="">查看全部</Button>
          </div>
        ) : (
          <div className="nkb-project-deck" data-nkb-projects="">
            {hallProjects.map((p: any) => {
              const starred = starredProjects.includes(String(p.id))
              const updatedAt = projectUpdatedAt(p)
              return (
                <article key={p.id} className="nkb-project-unit">
                  <Pressable
                    className="nkb-project-hall-card"
                    onClick={() => openProjectDetail(p.id, 'projects', `[data-nkb-project-open="${p.id}"]`)}
                    data-nkb-project-card={p.id}
                    data-nkb-project-id={p.id}
                    data-nkb-target={focusProjectId === p.id ? 'true' : undefined}
                    data-nkb-project-open={p.id}
                    aria-label={`查看项目 ${projectDisplayName(p)}`}
                  >
                    <span className="nkb-project-hall-card__tag">{projectCategory(p)}</span>
                    <strong className="nkb-project-hall-card__name">{projectDisplayName(p)}</strong>
                    <span className="nkb-project-hall-card__goal">{p.goal || '待补充'}</span>
                    <span className="nkb-project-hall-card__now">
                      <span className="nkb-project-hall-card__nowrow">
                        <span className="nkb-project-hall-card__label">当前进展</span>
                        {updatedAt ? <time>{formatRelativeDateTime(updatedAt)}</time> : null}
                      </span>
                      <span className="nkb-project-hall-card__progress">{projectProgressText(p) || '待补充'}</span>
                    </span>
                  </Pressable>
                  <Pressable
                    className={`nkb-project-star ${starred ? 'is-starred' : ''}`.trim()}
                    aria-pressed={starred}
                    aria-label={starred ? `取消常用 ${projectDisplayName(p)}` : `设为常用 ${projectDisplayName(p)}`}
                    onClick={() => toggleProjectStar(String(p.id))}
                    data-nkb-project-star={p.id}
                  >{starred ? '★' : '☆'}</Pressable>
                </article>
              )
            })}
          </div>
        )}
        {newProjectDialog}
      </div>
    )
  }

  /* ------------------------------- skills tab ------------------------------ */

  const renderSkills = () => {
    const categories = skillCategories(skills)
    const visibleSkills = filterSkills(skills, skillCategoryFilter, skillQuery)
    return (
      <>
        <div className="nkb-section-head">
          <div>
            <h2 className="wb-section-title">技能库</h2>
            <p className="nkb-panel__note">按你想完成的任务找技能。这里展示已收录的能力，能否直接使用取决于工作台配置。</p>
          </div>
        </div>
        <div className="nkb-project-tools">
          <div className="nkb-project-filters" role="group" aria-label="技能分类筛选">
            {categories.map((c) => (
              <Pressable
                key={c}
                className={`nkb-project-filter ${skillCategoryFilter === c ? 'is-active' : ''}`.trim()}
                aria-pressed={skillCategoryFilter === c}
                onClick={() => setSkillCategoryFilter(c)}
                data-nkb-skill-category-filter={c}
              >{c}</Pressable>
            ))}
          </div>
          <div className="nkb-project-tools__right">
            <SearchField
              value={skillQuery}
              onChange={(value) => setSkillQuery(value)}
              placeholder="搜索任务或技能名，如「排版」"
              ariaLabel="搜索技能"
              size="sm"
              inputData={{ 'data-nkb-skill-search': '' }}
            />
          </div>
        </div>
        {skills.length === 0 ? (
          <div className="nkb-panel" data-nkb-skills-empty="">
            <EmptyState
              icon={<IconSkillOutlineRegular size={18} />}
              title="还没有收录 Skill"
              hint="在本地进入 08-AI工具与工作流/01-Skills技能库/，新建一个技能目录并放入带 name、description 的 SKILL.md，或直接复制技能文件夹到这里；插件会自动识别整包内容与修订。"
            />
          </div>
        ) : visibleSkills.length === 0 ? (
          <div className="nkb-project-nomatch" data-nkb-skills-nomatch="">
            <p className="nkb-muted">没有匹配的技能。</p>
            <Button variant="ghost" size="sm" onClick={() => { setSkillCategoryFilter('全部'); setSkillQuery('') }} data-nkb-skill-clear-filter="">清除筛选</Button>
          </div>
        ) : (
          <div className="nkb-skill-grid" data-nkb-skills="">
            {visibleSkills.map((s: any, index: number) => {
              const valid = skillIsValid(s)
              const title = String(s.displayName || s.name || s.rel || '未命名技能')
              const category = String(s.category || '')
              return (
                <article
                  key={s.rel || s.name || index}
                  className="nkb-skill-card2"
                  data-nkb-skill={s.rel || s.name}
                  data-skill-status={valid ? 'valid' : 'invalid'}
                  data-skill-valid={valid ? 'true' : 'false'}
                >
                  <div className="nkb-skill-card2__head">
                    <h3>{title}</h3>
                    {category ? <Chip>{category}</Chip> : null}
                  </div>
                  <p className="nkb-skill-card2__desc">{s.description || '（缺少 description）'}</p>
                  {!valid ? (
                    uiMode === 'developer' ? (
                      <div data-skill-error="">
                        <Banner tone="error" role="alert">
                          {s.error || 'SKILL.md 格式无效'}
                          {s.updatedAt ? <span className="nkb-muted"> · 保留上次有效记录（{formatTime(s.updatedAt)}）</span> : null}
                        </Banner>
                      </div>
                    ) : (
                      <p className="nkb-skill-card2__invalid" data-skill-error="">说明文件不完整，暂不可用</p>
                    )
                  ) : null}
                  {s.input ? <p className="nkb-skill-card2__io"><span>你提供</span>{String(s.input)}</p> : null}
                  {s.output ? <p className="nkb-skill-card2__io"><span>你得到</span>{String(s.output)}</p> : null}
                  {uiMode === 'developer' ? (
                    <dl className="nkb-fields nkb-fields--skills">
                      <div className="nkb-field"><dt>来源</dt><dd data-skill-source="">{skillSourceText(s)}</dd></div>
                      <div className="nkb-field"><dt>声明版本</dt><dd data-skill-version="">{s.version || `本地修订 r${s.revision ?? 0}`}</dd></div>
                      <div className="nkb-field"><dt>本地修订</dt><dd data-skill-revision="">r{s.revision ?? 0}</dd></div>
                      <div className="nkb-field"><dt>整包 Hash</dt><dd className="nkb-mono" title={skillHash(s)} data-skill-hash={skillHash(s)}>{skillHash(s) ? shortHash(skillHash(s)) : '—'}</dd></div>
                      <div className="nkb-field"><dt>最近变更</dt><dd>{formatTime(s.updatedAt || s.detectedAt)}</dd></div>
                      <div className="nkb-field"><dt>包内文件</dt><dd>{Array.isArray(s.files) && s.files.length > 0 ? `${s.files.length} 个：${s.files.join('、')}` : '—'}</dd></div>
                      <div className="nkb-field"><dt>DSH 生效版本</dt><dd data-skill-host-effective="">{!s.hostEffective || s.hostEffective.status === 'unknown' ? '未知（插件不安装、不启用）' : `${s.hostEffective.status}${s.hostEffective.version ? ` · ${s.hostEffective.version}` : ''}`}</dd></div>
                    </dl>
                  ) : null}
                  <details className="nkb-skill-card2__example">
                    <summary>看使用示例</summary>
                    <div className="nkb-skill-card2__example-body">
                      {s.example ? <p>“{String(s.example)}”</p> : <p className="nkb-muted">暂无使用示例。</p>}
                      <p className="nkb-muted">原技能名　{s.name || title}</p>
                      <div className="nkb-row">
                        <Button variant="ghost" size="sm" onClick={() => void openDoc(`${s.rel}/SKILL.md`)} data-nkb-open-skill={s.rel}>查看 SKILL.md</Button>
                      </div>
                    </div>
                  </details>
                </article>
              )
            })}
          </div>
        )}
        <div data-nkb-skills-notice="">
          <Banner tone="info">
            放在 <span className="nkb-mono">{'08-AI工具与工作流/01-Skills技能库/<技能名>/SKILL.md'}</span> 的技能会被收录与版本追踪；这里<strong>绝不执行脚本、不联网、不安装、不启用、不注入指令</strong>，收录不代表可直接运行。
          </Banner>
        </div>
      </>
    )
  }

  /* ------------------------------- recent tab ------------------------------ */

  const renderRecent = () => {
    const pendingDrafts = pendingDraftsByProject(projects)
    const invalidSkills = invalidSkillsOf(skills)
    const failedReason = error || syncError || meta.lastScanError || null
    const lastSuccess = meta.lastScanAt || lastRefreshOkAt
    const days = filterRecentDays(groupRecentChanges(changeLog, projects, skills), recentKindFilter, recentQuery)
    const kindLabelOf = (kind: string) => (kind === 'project' ? '项目' : kind === 'skill' ? '技能' : '资料')
    const clickableOf = (item: any): string | null => {
      if (item.type === 'added' || item.type === 'updated') {
        return allFileRels.has(item.rel) ? item.rel : null
      }
      if (item.type === 'skill-updated') {
        const main = `${item.rel}/SKILL.md`
        return allFileRels.has(main) ? main : null
      }
      return null
    }
    return (
      <>
        <div className="nkb-section-head">
          <div>
            <h2 className="wb-section-title">最近更新</h2>
            <p className="nkb-panel__note">同一天、同一项目的文件变化合并展示，点击展开明细。</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSyncDetailsOpen((v) => !v)}
            aria-expanded={syncDetailsOpen}
            data-nkb-sync-details=""
          >同步详情</Button>
        </div>
        {syncDetailsOpen ? (
          <section className="nkb-panel nkb-sync-details" data-nkb-sync-details-panel="">
            <div className="nkb-sync-grid" data-nkb-sync-status="">
              <div className="nkb-sync-item"><span className="nkb-sync-label">上次同步</span><div data-nkb-last-scan="">{lastSuccess ? formatFullTime(lastSuccess) : '尚无成功记录'}</div></div>
              <div className="nkb-sync-item"><span className="nkb-sync-label">最近变更</span><div>{meta.lastChangeAt ? formatFullTime(meta.lastChangeAt) : '暂无'}</div></div>
              <div className="nkb-sync-item"><span className="nkb-sync-label">自动更新</span><div>{meta.missingRoot ? '根目录离线（保留本地视图）' : meta.watcher === 'fs.watch' ? '文件监听中' : meta.watcher === 'poll' ? '低频轮询中' : '已停止'}</div></div>
              <div className="nkb-sync-item"><span className="nkb-sync-label">待确认</span><div data-nkb-pending="">{pendingDrafts.length + invalidSkills.length > 0 ? `新文件候选 ${pendingDrafts.length} 项 · 无效技能 ${invalidSkills.length} 项` : '无'}</div></div>
              {readOnly ? <div className="nkb-sync-item"><span className="nkb-sync-label">连接方式</span><div>只读模式</div></div> : null}
            </div>
            {failedReason ? <Banner tone="error" role="alert" data-nkb-sync-error=""><strong>失败原因：</strong>{failedReason}</Banner> : null}
            <div className="nkb-row">
              <Button
                variant="outline"
                size="sm"
                icon={<IconRefreshOutlineRegular size={15} />}
                onClick={() => void syncNow()}
                disabled={busy}
                data-nkb-check-now=""
                aria-label="立即检查知识库更新"
              >{busy ? '检查中…' : failedReason ? '重试检查' : '立即检查更新'}</Button>
            </div>
            {pendingDrafts.length > 0 ? (
              <div className="nkb-drafts" data-nkb-pending-drafts="">
                <div className="nkb-drafts__title">待确认的新文件（仅提示，不顶替正式交付）</div>
                <div className="nkb-row">
                  {pendingDrafts.map((d: any) => (
                    <Pressable key={`${d.projectId}:${d.rel}`} className="wb-link nkb-draft-link" onClick={() => void openDoc(d.rel)} data-nkb-draft={d.rel} title={d.rel}>
                      {d.projectName} · {d.name || String(d.rel).split('/').pop()} · {formatTime(d.updatedAt)}
                    </Pressable>
                  ))}
                </div>
              </div>
            ) : null}
            {invalidSkills.length > 0 ? (
              <Banner
                tone="warn"
                role="status"
                data-nkb-invalid-skills=""
                action={<Button variant="ghost" size="sm" onClick={() => switchTab('skills')} data-nkb-goto-skills="">查看技能库</Button>}
              >
                待修复的技能说明：{invalidSkills.map((s: any) => s.name).join('、')}
              </Banner>
            ) : null}
          </section>
        ) : null}
        <div className="nkb-project-tools">
          <div className="nkb-project-filters" role="group" aria-label="更新类型筛选">
            {([['all', '全部'], ['project', '项目'], ['material', '资料'], ['skill', '技能']] as Array<[RecentKindFilter, string]>).map(([value, label]) => (
              <Pressable
                key={value}
                className={`nkb-project-filter ${recentKindFilter === value ? 'is-active' : ''}`.trim()}
                aria-pressed={recentKindFilter === value}
                onClick={() => setRecentKindFilter(value)}
                data-nkb-recent-filter={value}
              >{label}</Pressable>
            ))}
          </div>
          <div className="nkb-project-tools__right">
            <SearchField
              value={recentQuery}
              onChange={(value) => setRecentQuery(value)}
              placeholder="搜索项目、技能或文件名"
              ariaLabel="搜索最近更新"
              size="sm"
              inputData={{ 'data-nkb-recent-search': '' }}
            />
          </div>
        </div>
        <section data-nkb-recent="">
          {changeLog.length === 0 ? (
            <div data-nkb-changes-empty="">
              <EmptyState
                compact
                title="暂无变更记录"
                hint={changeLogReset ? '更早的变更记录已超出保留范围，当前没有可读取的记录。' : '在本地修改文件后会自动出现在这里。'}
              />
            </div>
          ) : days.length === 0 ? (
            <div className="nkb-project-nomatch" data-nkb-recent-nomatch="">
              <p className="nkb-muted">没有匹配的更新记录。</p>
              <Button variant="ghost" size="sm" onClick={() => { setRecentKindFilter('all'); setRecentQuery('') }} data-nkb-recent-clear-filter="">清除筛选</Button>
            </div>
          ) : (
            days.map((day) => (
              <div key={day.key} className="nkb-recent-day">
                <h3 className="nkb-recent-day__label">{day.label}</h3>
                {day.groups.map((group) => (
                  <details key={group.key} className="nkb-recent-group" data-nkb-recent-group={group.kind} data-nkb-change-group={group.title}>
                    <summary className="nkb-recent-group__summary">
                      <time>{formatClockTime(group.at)}</time>
                      <Chip>{kindLabelOf(group.kind)}</Chip>
                      <span className="nkb-recent-group__text">
                        <strong>{group.title}</strong>
                        {group.summary ? <small>{group.summary}</small> : null}
                      </span>
                    </summary>
                    <div className="nkb-recent-group__items">
                      {group.items.map((item, i) => {
                        const clickable = clickableOf(item)
                        return (
                          <div key={`${item.revision ?? ''}|${item.type}|${item.rel}|${i}`} className="nkb-recent-item" data-nkb-change={item.rel} data-change-type={item.type}>
                            <Chip>{item.label}</Chip>
                            {clickable ? (
                              <Pressable className="wb-link nkb-change__rel" onClick={() => void openDoc(clickable)}>{item.name || item.rel}</Pressable>
                            ) : (
                              <span className="nkb-change__rel">{item.name || item.rel}</span>
                            )}
                          </div>
                        )
                      })}
                      {group.kind === 'project' && group.projectId ? (
                        <Pressable
                          className="nkb-recent-group__project"
                          onClick={() => openProjectDetail(group.projectId as string, 'recent', `[data-nkb-recent-view-project="${group.projectId}"]`)}
                          data-nkb-recent-view-project={group.projectId}
                        >查看项目 ›</Pressable>
                      ) : null}
                    </div>
                  </details>
                ))}
              </div>
            ))
          )}
        </section>
      </>
    )
  }

  /* ------------------------------- page shell ------------------------------ */

  const renderSettings = () => {
    const connection = knowledgeConnectionState(meta)
    const permission = knowledgePermissionState(meta)
    const rootSourceRaw = typeof meta?.rootSource === 'string' ? meta.rootSource : ''
    const developerStatus = knowledgeHeaderStatus(meta || {}, 'developer')
    const developerTone = developerStatus.tone === 'ok' ? 'nkb-status--ok' : 'nkb-status--warn'
    const lastScanText = meta?.lastScanAt ? formatFullTime(meta.lastScanAt) : '尚无扫描记录'
    const lastChangeText = meta?.lastChangeAt ? formatFullTime(meta.lastChangeAt) : '暂无变更'
    const revisionText = typeof meta?.revision === 'number' ? `r${meta.revision}` : '—'
    const libraryId = meta?.libraryId ? String(meta.libraryId) : '—'
    return (
      <div className="nkb-settings" data-nkb-settings="">
        <UiModeSwitch
          mode={uiMode}
          onChange={setUiMode}
          pluginLabel="知识库"
          idPrefix="nkb"
        />

        <section className="nkb-panel nkb-settings__card" data-nkb-settings-section="connection">
          <div className="nkb-settings__head">
            <div>
              <h2 className="wb-section-title">知识库设置</h2>
              <p className="nkb-panel__note">查看当前连接与位置，或切换到一个新的知识库目录。</p>
            </div>
            {readOnly ? <Chip tone="warn">只读模式</Chip> : null}
          </div>
          <dl className="nkb-settings__facts">
            <div className="nkb-settings__fact" data-nkb-settings-field="status">
              <dt>连接状态</dt>
              <dd>
                <span
                  className={`nkb-status ${connection.tone === 'ok' ? 'nkb-status--ok' : 'nkb-status--warn'}`}
                  data-nkb-settings-status={connection.tone}
                >
                  <span className="nkb-status__text">{connection.label}</span>
                </span>
              </dd>
            </div>
            <div className="nkb-settings__fact" data-nkb-settings-field="root">
              <dt>当前知识库位置</dt>
              <dd>
                <span
                  className={`nkb-mono nkb-settings__path ${connection.rootText === '未连接' ? 'is-empty' : ''}`.trim()}
                  data-nkb-settings-root=""
                  title={connection.rootText}
                >{connection.rootText}</span>
              </dd>
            </div>
          </dl>
          <div className="nkb-settings__actions">
            <Button
              variant="primary"
              size="sm"
              icon={<IconFolderOpenRegular size={15} />}
              onClick={openLibraryFromSettings}
              data-nkb-settings-open-library=""
            >打开资料库</Button>
            <Button
              variant="outline"
              size="sm"
              onClick={startReconfigureFromSettings}
              disabled={!reconfigureAllowed}
              data-nkb-reconfigure=""
              {...(!reconfigureAllowed ? { 'data-nkb-reconfigure-locked': '' } : {})}
            >更换知识库位置…</Button>
            {uiMode === 'user' ? (
              <Button variant="ghost" size="sm" onClick={closeSettings} data-nkb-settings-return="">返回知识库</Button>
            ) : null}
          </div>
          {!reconfigureAllowed ? (
            <p className="nkb-panel__note" data-nkb-reconfigure-hint="">
              {readOnly
                ? '当前知识库为只读模式，不能在面板内更改位置。'
                : '当前位置由工作台启动配置或环境变量指定，不能在面板内修改。'}
            </p>
          ) : null}
        </section>

        {uiMode === 'developer' ? (
          <section className="nkb-panel nkb-settings__card" data-nkb-settings-section="developer">
            <div className="nkb-settings__head">
              <div>
                <h2 className="wb-section-title">数据根与同步</h2>
                <p className="nkb-panel__note">开发者信息：平台查看器、同步方式、扫描时间、修订与资料库位置来源。</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                icon={<IconRefreshOutlineRegular size={15} />}
                onClick={() => void syncNow()}
                disabled={busy}
                aria-label="立即同步知识库"
                data-nkb-sync=""
                data-nkb-settings-sync=""
              >
                <span className="nkb-sync-btn__label">{busy ? '同步中…' : '立即同步'}</span>
              </Button>
            </div>
            <dl className="nkb-settings__facts nkb-settings__facts--two">
              <div className="nkb-settings__fact" data-nkb-settings-field="viewer">
                <dt>平台查看器</dt>
                <dd data-nkb-settings-viewer="">工作台 Web 面板</dd>
              </div>
              <div className="nkb-settings__fact" data-nkb-settings-field="watcher">
                <dt>同步方式</dt>
                <dd>
                  <span
                    className={`nkb-status ${developerTone}`.trim()}
                    data-nkb-settings-watcher=""
                    data-nkb-watcher={developerStatus.watcher}
                  >
                    <span className="nkb-status__text">{developerStatus.label}</span>
                  </span>
                </dd>
              </div>
              <div className="nkb-settings__fact" data-nkb-settings-field="last-scan">
                <dt>最近扫描</dt>
                <dd data-nkb-settings-last-scan="">{lastScanText}</dd>
              </div>
              <div className="nkb-settings__fact" data-nkb-settings-field="last-change">
                <dt>最近变更</dt>
                <dd data-nkb-settings-last-change="">{lastChangeText}</dd>
              </div>
              <div className="nkb-settings__fact" data-nkb-settings-field="revision">
                <dt>当前修订</dt>
                <dd className="nkb-mono" data-nkb-settings-revision="">{revisionText}</dd>
              </div>
              <div className="nkb-settings__fact" data-nkb-settings-field="library">
                <dt>资料库 ID</dt>
                <dd className="nkb-mono" data-nkb-settings-library="">{libraryId}</dd>
              </div>
              <div className="nkb-settings__fact" data-nkb-settings-field="root-source">
                <dt>位置来源（rootSource）</dt>
                <dd data-nkb-settings-root-source={rootSourceRaw || 'unknown'}>{knowledgeRootSourceLabel(rootSourceRaw)}</dd>
              </div>
              <div className="nkb-settings__fact" data-nkb-settings-field="permission">
                <dt>只读与锁定</dt>
                <dd data-nkb-settings-permission={permission.key}>{permission.label}</dd>
              </div>
            </dl>
            {meta?.lockConflict ? (
              <Banner tone="warn" role="status" data-nkb-settings-lock="">
                另一个知识库实例正在写入此目录{meta.lockConflict.pid ? `（PID ${meta.lockConflict.pid}）` : ''}，当前以只读方式连接。
              </Banner>
            ) : null}
            <div className="nkb-settings__actions">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => switchTab('recent')}
                data-nkb-settings-open-recent=""
              >查看最近更新与变更记录</Button>
            </div>
          </section>
        ) : null}
      </div>
    )
  }

  if (panelState === 'loading') {
    return (
      <PageShell className={shellClass} {...rootAttrs}>
        {pageHeader}
        <PageBody className="nkb-body">
          <KnowledgeLoadingView />
        </PageBody>
      </PageShell>
    )
  }

  if (panelState === 'error') {
    return (
      <PageShell className={shellClass} {...rootAttrs}>
        {pageHeader}
        <PageBody className="nkb-body">
          <KnowledgeErrorView
            message={loadError || '知识库服务暂时不可用。'}
            onRetry={() => void reloadAll('retry')}
          />
        </PageBody>
      </PageShell>
    )
  }

  if (panelState === 'unconfigured' || panelState === 'uninitialized' || onboardingVisible) {
    return (
      <PageShell className={shellClass} {...rootAttrs}>
        {pageHeader}
        <PageBody className="nkb-body nkb-onboarding-body">
          {banners}
          <KnowledgeOnboarding
            meta={meta}
            pickDirectory={pickDirectory}
            onFinished={async () => { setOnboardingVisible(false); setSelectedProjectId(null); setTab(knowledgeDefaultTab(uiMode)); await reloadAll('onboarding') }}
            onOpenConversation={() => { setOnboardingVisible(false); setSelectedProjectId(null); setTab(knowledgeDefaultTab(uiMode)); void reloadAll('onboarding'); openConversationPanel?.() }}
          />
        </PageBody>
      </PageShell>
    )
  }

  const isLibraryTab = tab === 'library' && !(reconfiguring && reconfigureAllowed) && !showSettings

  return (
    <PageShell className={shellClass} {...rootAttrs}>
      {pageHeader}
      <PageBody fill={isLibraryTab} className="nkb-body">
        {banners}
        {reconfiguring && reconfigureAllowed ? (
          <SetupView
            meta={meta}
            mode="reconfigure"
            onDone={handleSetupDone}
            onCancel={() => setReconfiguring(false)}
            onBack={() => setReconfiguring(false)}
          />
        ) : showSettings ? (
          renderSettings()
        ) : (
          <>
            {tab === 'home' ? (
              <div role="tabpanel" id="nkb-panel-home" aria-labelledby="nkb-tab-home" className="nkb-tabpanel" data-nkb-panel="home">{renderHome()}</div>
            ) : null}
            {tab === 'library' ? (
              <div role="tabpanel" id="nkb-panel-library" aria-labelledby="nkb-tab-library" className="nkb-tabpanel nkb-tabpanel--fill" data-nkb-panel="library">{renderLibrary()}</div>
            ) : null}
            {tab === 'projects' ? (
              <div role="tabpanel" id="nkb-panel-projects" aria-labelledby="nkb-tab-projects" className="nkb-tabpanel" data-nkb-panel="projects">{renderProjects()}</div>
            ) : null}
            {tab === 'skills' ? (
              <div role="tabpanel" id="nkb-panel-skills" aria-labelledby="nkb-tab-skills" className="nkb-tabpanel" data-nkb-panel="skills">{renderSkills()}</div>
            ) : null}
            {tab === 'recent' ? (
              <div role="tabpanel" id="nkb-panel-recent" aria-labelledby="nkb-tab-recent" className="nkb-tabpanel" data-nkb-panel="recent">{renderRecent()}</div>
            ) : null}
          </>
        )}
      </PageBody>
    </PageShell>
  )
}

/* ---------------------------- conversation panel ------------------------- */

type SideProps = {
  sessionId?: string
  presentation?: string
  dismissOverlay?: () => void
  layout?: any
}

function KnowledgeSidebar({ sessionId, presentation, dismissOverlay, layout }: SideProps) {
  const sid = typeof sessionId === 'string' ? sessionId : ''
  const [meta, setMeta] = useState<any | null>(null)
  const [bindingRes, setBindingRes] = useState<any | null>(null)
  const [projects, setProjects] = useState<any[]>([])
  const [files, setFiles] = useState<any[]>([])
  const [filesLoading, setFilesLoading] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [bindingError, setBindingError] = useState<string | null>(null)
  const [opError, setOpError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerQuery, setPickerQuery] = useState('')
  const [seenRevision, setSeenRevision] = useState<number | null>(null)

  const aliveRef = useRef(true)
  const metaRef = useRef<any | null>(null)
  const bindingRef = useRef<any | null>(null)
  const revRef = useRef<number>(-1)
  const libKeyRef = useRef<string | null>(null)
  const seenKeyRef = useRef<string>('')
  const triggerRef = useRef<() => void>(() => {})
  const busyRef = useRef(false)
  const pickerOpenRef = useRef(false)
  const filesLoadedForRef = useRef<string | null>(null)
  const sessionRef = useRef(sid)
  const filesCtrlRef = useRef<AbortController | null>(null)
  const tickCtrlRef = useRef<AbortController | null>(null)
  busyRef.current = busy
  pickerOpenRef.current = pickerOpen
  sessionRef.current = sid

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      triggerRef.current = () => {}
      try { filesCtrlRef.current?.abort() } catch { /* ignore */ }
      try { tickCtrlRef.current?.abort() } catch { /* ignore */ }
    }
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => { if (aliveRef.current) setNotice(null) }, 4000)
    return () => clearTimeout(timer)
  }, [notice])

  const loadFiles = useCallback(async () => {
    if (!aliveRef.current) return
    try { filesCtrlRef.current?.abort() } catch { /* ignore */ }
    const ctrl = new AbortController()
    filesCtrlRef.current = ctrl
    setFilesLoading(true)
    try {
      const res = await api('/tree', { timeoutMs: 15000, signal: ctrl.signal })
      if (!aliveRef.current || ctrl.signal.aborted) return
      const flat = walkFiles(Array.isArray(res?.children) ? res.children : []).map((f) => ({ rel: f.rel, name: f.name, kind: f.kind }))
      flat.sort((a, b) => a.rel.localeCompare(b.rel))
      setFiles(flat)
      filesLoadedForRef.current = libKeyRef.current
    } catch (e) {
      if (aliveRef.current && !isAbortError(e)) setOpError(describeWorkbenchError(e))
    } finally {
      if (aliveRef.current && filesCtrlRef.current === ctrl) setFilesLoading(false)
    }
  }, [])

  const rememberSeen = useCallback((rev: number) => {
    if (!seenKeyRef.current || typeof rev !== 'number' || !Number.isFinite(rev)) return
    writeSeen(seenKeyRef.current, rev)
    setSeenRevision(rev)
  }, [])

  const applyMutationResult = useCallback((res: any, message: string) => {
    if (!aliveRef.current || !res) return
    bindingRef.current = res
    setBindingRes(res)
    const rev = typeof res?.revision === 'number' ? res.revision : metaRef.current?.revision
    if (typeof rev === 'number') {
      revRef.current = rev
      rememberSeen(rev)
    }
    setNotice(message)
    setOpError(null)
  }, [rememberSeen])

  /* ------------------------------ polling loop ----------------------------- */

  useEffect(() => {
    if (!sid) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null
    let tickBusy = false
    let projectsLoaded = false

    const schedule = () => {
      if (cancelled) return
      const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden'
      timer = setTimeout(() => { void tick() }, hidden ? HIDDEN_POLL_MS : POLL_MS)
    }

    const tick = async () => {
      if (cancelled || tickBusy) return
      tickBusy = true
      const ctrl = new AbortController()
      tickCtrlRef.current = ctrl
      try {
        let m: any
        try {
          m = await api('/meta', { timeoutMs: 12000, signal: ctrl.signal })
        } catch (e) {
          if (cancelled || ctrl.signal.aborted) return
          if (!isAbortError(e)) setFailed(describeWorkbenchError(e))
          return
        }
        if (cancelled || ctrl.signal.aborted || !aliveRef.current) return
        setFailed(null)
        metaRef.current = m
        setMeta(m)
        const nextLibKey = `${m.libraryId || ''}|${m.root || ''}`
        if (libKeyRef.current !== null && libKeyRef.current !== nextLibKey) {
          libKeyRef.current = nextLibKey
          bindingRef.current = null
          setBindingRes(null)
          setProjects([])
          setFiles([])
          setPickerOpen(false)
          setOpError(null)
          setNotice(null)
          setBindingError(null)
          revRef.current = -1
          projectsLoaded = false
          filesLoadedForRef.current = null
          seenKeyRef.current = seenStorageKey(sid, nextLibKey)
          setSeenRevision(readSeen(seenKeyRef.current))
        } else {
          libKeyRef.current = nextLibKey
          if (!seenKeyRef.current) {
            seenKeyRef.current = seenStorageKey(sid, nextLibKey)
            setSeenRevision(readSeen(seenKeyRef.current))
          }
        }
        if (m.configured && m.initialized) {
          try {
            const res = await api('/session/binding/get', { method: 'POST', body: { sessionId: sid }, timeoutMs: 12000, signal: ctrl.signal })
            if (cancelled || ctrl.signal.aborted || !aliveRef.current) return
            setBindingError(null)
            bindingRef.current = res
            setBindingRes(res)
            const rev = typeof res?.revision === 'number' ? res.revision : (typeof m.revision === 'number' ? m.revision : 0)
            const key = seenKeyRef.current
            if (key) {
              const stored = readSeen(key)
              if (stored === null) {
                writeSeen(key, rev)
                setSeenRevision(rev)
              } else if (stored > rev) {
                writeSeen(key, rev)
                setSeenRevision(rev)
              } else {
                setSeenRevision(stored)
              }
            }
            const changed = rev !== revRef.current
            if (changed || !projectsLoaded) {
              revRef.current = rev
              try {
                const p = await api('/projects', { timeoutMs: 12000, signal: ctrl.signal })
                if (!cancelled && !ctrl.signal.aborted && aliveRef.current) {
                  setProjects(Array.isArray(p?.projects) ? p.projects : [])
                  projectsLoaded = true
                }
              } catch { /* projects list is auxiliary for the select; next tick retries */ }
              if (pickerOpenRef.current) void loadFiles()
            }
          } catch (e) {
            if (cancelled || ctrl.signal.aborted || !aliveRef.current) return
            if (!isAbortError(e)) setBindingError(describeWorkbenchError(e))
          }
        } else {
          bindingRef.current = null
          setBindingRes(null)
          setProjects([])
        }
      } finally {
        if (tickCtrlRef.current === ctrl) tickCtrlRef.current = null
        tickBusy = false
        if (!cancelled) schedule()
      }
    }

    triggerRef.current = () => {
      if (cancelled) return
      if (timer) { clearTimeout(timer); timer = null }
      if (!tickBusy) void tick()
    }
    void tick()

    const onVisibility = () => {
      if (cancelled || typeof document === 'undefined') return
      if (document.visibilityState === 'visible') triggerRef.current()
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      try { tickCtrlRef.current?.abort() } catch { /* ignore */ }
      if (timer) clearTimeout(timer)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      triggerRef.current = () => {}
    }
  }, [sid, loadFiles])

  /* ------------------------------ mutations -------------------------------- */

  const mutateBinding = useCallback(async (patch: { projectId?: string | null; pinned?: string[] }, message: string) => {
    if (!sessionRef.current) return
    if (busyRef.current) return
    const m = metaRef.current
    if (m?.readOnly || m?.lockConflict) { setOpError('当前知识库为只读模式（另一个实例正在写入），无法修改会话绑定。'); return }
    if (m?.missingRoot) { setOpError('知识库根目录离线，恢复后才能修改会话绑定。'); return }
    busyRef.current = true
    setBusy(true); setOpError(null); setNotice(null)
    try {
      const res = await api('/session/binding/set', { method: 'POST', body: { sessionId: sessionRef.current, ...patch }, timeoutMs: 15000 })
      if (!aliveRef.current) return
      applyMutationResult(res, message)
      triggerRef.current()
    } catch (e) {
      if (!aliveRef.current || isAbortError(e)) return
      setOpError(describeWorkbenchError(e))
      if (errorStatus(e) === 423 || errorCodeOf(e) === 'LIBRARY_LOCKED') triggerRef.current()
      if (errorStatus(e) === 409 || errorCodeOf(e) === 'REVISION_CONFLICT') triggerRef.current()
    } finally {
      busyRef.current = false
      if (aliveRef.current) setBusy(false)
    }
  }, [applyMutationResult])

  const togglePin = useCallback((rel: string) => {
    const current: string[] = Array.isArray(bindingRef.current?.binding?.pinned) ? bindingRef.current.binding.pinned : []
    const pinned = current.includes(rel) ? current.filter((r) => r !== rel) : [...current, rel]
    return mutateBinding({ pinned }, current.includes(rel) ? '已取消选取该资料。' : '已选取该资料。')
  }, [mutateBinding])

  const markSeen = () => {
    const rev = metaRef.current?.revision
    if (typeof rev === 'number') rememberSeen(rev)
  }

  const openWithIntent = (intent?: { projectId?: string | null; docRel?: string | null }) => {
    const b = bindingRef.current?.binding
    const projectId = intent && 'projectId' in intent ? intent.projectId ?? null : (b?.projectId ?? null)
    requestKnowledgeIntent(intent ? { ...intent, projectId } : (projectId ? { projectId } : {}))
    markSeen()
    try { layout?.selectPanel?.(PANEL_KEY) } catch { /* ignore */ }
    try { dismissOverlay?.() } catch { /* ignore */ }
  }

  const openTab = (tab: Tab) => {
    requestKnowledgeIntent({ tab })
    markSeen()
    try { layout?.selectPanel?.(PANEL_KEY) } catch { /* ignore */ }
    try { dismissOverlay?.() } catch { /* ignore */ }
  }

  const togglePicker = () => {
    if (pickerOpen) { setPickerOpen(false); return }
    setPickerOpen(true)
    if (filesLoadedForRef.current !== libKeyRef.current || files.length === 0) void loadFiles()
  }

  /* --------------------------------- render -------------------------------- */

  const binding = bindingRes?.binding ?? null
  const boundProjectId: string | null = binding?.projectId ?? null
  const boundProject: any | null = boundProjectId
    ? (bindingRes?.project ?? projects.find((p: any) => p.id === boundProjectId) ?? null)
    : null
  const pinned: string[] = Array.isArray(binding?.pinned) ? binding.pinned : []
  const pinnedSet = new Set(pinned)
  const readOnly = panelReadOnly(meta)
  const offline = panelOffline(meta)
  const ready = Boolean(meta && meta.configured && meta.initialized)
  const currentRevision = typeof meta?.revision === 'number' ? meta.revision : null
  const showUpdate = Boolean(ready && currentRevision !== null && seenRevision !== null && currentRevision > seenRevision)
  const writeDisabled = busy || readOnly || offline

  const sideState = deriveSideState({ sid, failed, meta, bindingError, bindingRes, boundProjectId, boundProject })
  const filteredFiles = filterSidebarFiles(files, pickerQuery)
  const draftsOfBound: any[] = boundProject && Array.isArray(boundProject.drafts) ? boundProject.drafts : []
  const sideProjectOptions = buildSideProjectOptions(projects, boundProjectId, boundProject)

  return (
    <div
      className={`nkb-side wb-ui ${presentation === 'overlay' ? 'nkb-side--overlay' : ''}`.trim()}
      data-workbench-knowledge-summary=""
      data-nkb-sidebar-summary=""
      data-nkb-side-state={sideState}
      data-nkb-side-session={sid}
      data-nkb-side-revision={currentRevision !== null ? String(currentRevision) : ''}
      data-nkb-side-readonly={readOnly ? 'true' : 'false'}
      role="group"
      aria-label="知识库会话摘要"
    >
      <div className="nkb-side__head">
        <span className="nkb-side__title">知识库</span>
        {meta && meta.configured && meta.initialized ? (
          <span className="nkb-side__meta" data-nkb-side-meta="">{offline ? '离线' : readOnly ? '只读' : `资料 ${meta.docsCount ?? 0} 份 · r${currentRevision ?? 0}`}</span>
        ) : null}
      </div>

      {failed ? (
        <Banner
          tone="warn"
          role="status"
          data-nkb-side-service-error=""
          action={<Button variant="ghost" size="sm" onClick={() => triggerRef.current()} data-nkb-side-retry="">重试</Button>}
        >
          知识库服务暂不可用：{failed}
        </Banner>
      ) : null}

      {!sid ? <p className="nkb-side__note" data-nkb-side-no-session="">未获取到当前会话标识，无法读取知识库绑定。</p> : null}

      {sid && !meta && !failed ? (
        <div className="nkb-side__loading" data-nkb-side-loading="">
          <SkeletonRows rows={3} label="正在读取知识库与当前会话绑定…" />
        </div>
      ) : null}

      {sid && failed && !meta ? (
        <Banner
          tone="error"
          role="alert"
          data-nkb-side-error=""
          action={<Button variant="ghost" size="sm" onClick={() => triggerRef.current()} data-nkb-side-retry="">重试</Button>}
        >
          知识库服务暂不可用。
        </Banner>
      ) : null}

      {sid && meta && (!meta.configured || !meta.initialized) ? (
        <div className="nkb-side__empty" data-nkb-side-uninitialized="">
          <div>{meta.configured ? '知识库尚未初始化，请先完成目录确认。' : '尚未配置知识库。'}</div>
          <Button variant="outline" size="sm" onClick={() => openWithIntent({})} data-nkb-side-setup="">去设置知识库</Button>
        </div>
      ) : null}

      {sid && ready ? (
        <>
          {offline ? (
            <Banner tone="warn" role="status" data-nkb-side-offline="">知识库根目录离线，已保留本地视图；恢复后自动补齐。</Banner>
          ) : null}
          {readOnly ? (
            <Banner tone="warn" role="status" data-nkb-side-readonly-banner="">只读模式：另一个实例正在写入此目录，会话绑定与资料选取已停用。</Banner>
          ) : null}
          {bindingError ? (
            <Banner
              tone="error"
              role="alert"
              data-nkb-side-binding-error=""
              action={<Button variant="ghost" size="sm" onClick={() => triggerRef.current()} data-nkb-side-retry="">重试</Button>}
            >
              读取会话绑定失败：{bindingError}
            </Banner>
          ) : null}
          {!bindingRes && !bindingError ? (
            <div className="nkb-side__loading" data-nkb-side-loading="">
              <SkeletonRows rows={2} label="正在读取当前会话绑定…" />
            </div>
          ) : null}

          {bindingRes ? (
            <>
              <div className="nkb-side__field">
                <span className="nkb-side__label">绑定项目</span>
                <Select
                  ariaLabel="为当前会话选择绑定项目"
                  value={boundProjectId ?? ''}
                  onChange={(value) => { void mutateBinding({ projectId: value || null }, value ? '已绑定项目。' : '已取消项目绑定。') }}
                  options={sideProjectOptions}
                  disabled={writeDisabled}
                  triggerData={{ 'data-nkb-side-project-select': '' }}
                  triggerClassName="nkb-side__select"
                  className="nkb-side__selectwrap"
                />
              </div>

              {boundProjectId && boundProject ? (
                <div className="nkb-side__project" data-nkb-side-project={boundProject.id}>
                  <div className="nkb-side__project-name" data-nkb-side-project-name="">{boundProject.name}</div>
                  <div className="nkb-side__row"><span className="nkb-side__rowlabel">下一步</span><span data-nkb-side-next="">{boundProject.next || '待补充'}</span></div>
                  <div className="nkb-side__row"><span className="nkb-side__rowlabel">最新交付</span>
                    <span className="nkb-side__value">
                      {boundProject.delivery && boundProject.delivery.exists ? (
                        <Pressable
                          className="wb-link nkb-side__link"
                          onClick={() => openWithIntent({ projectId: boundProject.id, docRel: boundProject.delivery.rel })}
                          data-nkb-side-open-delivery={boundProject.delivery.rel}
                          title={boundProject.delivery.rel}
                        >{boundProject.delivery.name || String(boundProject.delivery.rel).split('/').pop()}</Pressable>
                      ) : boundProject.delivery ? <span className="nkb-status nkb-status--warn">原交付文件已不存在</span> : <span className="nkb-side__muted" data-nkb-side-delivery-none="">未指定</span>}
                    </span>
                  </div>
                  {draftsOfBound.length > 0 ? (
                    <div className="nkb-side__hint" data-nkb-side-drafts="">有新文件 {draftsOfBound.length} 个（仅提示，不替换正式交付）</div>
                  ) : null}
                </div>
              ) : boundProjectId ? (
                <div className="nkb-side__empty" data-nkb-side-project-missing="">
                  绑定项目已不存在（可能已被删除）。请重新选择绑定项目。
                </div>
              ) : (
                <div className="nkb-side__empty" data-nkb-side-unbound="">当前会话尚未绑定项目</div>
              )}

              {showUpdate ? (
                <div className="nkb-side__update" role="status" data-nkb-side-update="">
                  <span>本会话上次查看 r{seenRevision} 后，知识库有更新（当前 r{currentRevision}）。</span>
                  <Button variant="ghost" size="sm" onClick={markSeen} data-nkb-side-mark-seen="" aria-label="将知识库更新标记为已读">知道了</Button>
                </div>
              ) : null}

              <div className="nkb-side__section-head">
                <span className="nkb-side__label">已选取资料（{pinned.length}）</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={togglePicker}
                  disabled={writeDisabled}
                  aria-expanded={pickerOpen}
                  data-nkb-side-pick-toggle=""
                >{pickerOpen ? '收起选取' : '选取资料'}</Button>
              </div>
              {pinned.length === 0 ? (
                <p className="nkb-side__note" data-nkb-side-pinned-empty="">尚未选取资料</p>
              ) : (
                <ul className="nkb-side__pins" data-nkb-side-pinned="">
                  {pinned.map((rel) => (
                    <li key={rel} className="nkb-side__pin" data-nkb-side-pinned-item={rel}>
                      <Pressable
                        className="wb-link nkb-side__pin-link"
                        onClick={() => openWithIntent({ projectId: boundProjectId, docRel: rel })}
                        title={rel}
                        data-nkb-side-open-pinned={rel}
                      >{String(rel).split('/').pop()}</Pressable>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void togglePin(rel)}
                        disabled={writeDisabled}
                        aria-label={`取消选取 ${rel}`}
                        data-nkb-side-unpin={rel}
                      >取消选取</Button>
                    </li>
                  ))}
                </ul>
              )}
              {pickerOpen ? (
                <div className="nkb-side__picker" data-nkb-side-picker="">
                  <SearchField
                    value={pickerQuery}
                    onChange={(value) => setPickerQuery(value)}
                    placeholder="筛选库内文件…"
                    ariaLabel="筛选库内文件"
                    size="sm"
                    fullWidth
                    inputData={{ 'data-nkb-side-filter': '' }}
                    clearLabel="清除筛选"
                  />
                  {filesLoading ? <p className="nkb-side__note">正在读取库内文件…</p> : files.length === 0 ? (
                    <p className="nkb-side__note">知识库暂无可选取文件。</p>
                  ) : filteredFiles.length === 0 ? (
                    <p className="nkb-side__note">没有匹配的文件。</p>
                  ) : (
                    <ul className="nkb-side__filelist">
                      {filteredFiles.slice(0, 60).map((f: any) => {
                        const isPinned = pinnedSet.has(f.rel)
                        return (
                          <li key={f.rel} className="nkb-side__filerow">
                            <Button
                              variant={isPinned ? 'outline' : 'ghost'}
                              size="sm"
                              onClick={() => void togglePin(f.rel)}
                              disabled={writeDisabled}
                              aria-pressed={isPinned}
                              aria-label={`${isPinned ? '取消选取' : '选取'} ${f.rel}`}
                              data-nkb-side-pick-file={f.rel}
                            >{isPinned ? '已选取' : '选取'}</Button>
                            <span className="nkb-side__filename" title={f.rel}>{f.rel}</span>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                  {filteredFiles.length > 60 ? <p className="nkb-side__note">仅显示前 60 项，请继续输入筛选。</p> : null}
                </div>
              ) : null}
            </>
          ) : null}
        </>
      ) : null}

      {opError ? <Banner tone="error" role="alert" data-nkb-side-error-message="">{opError}</Banner> : null}
      {notice ? <Banner tone="ok" role="status" aria-live="polite" data-nkb-side-notice="">{notice}</Banner> : null}

      {ready ? (
        <div className="nkb-side__quick" data-nkb-side-quick="">
          <Pressable className="wb-link nkb-side__quicklink" data-nkb-side-open-tab="home" onClick={() => openTab('home')}>总控台</Pressable>
          <Pressable className="wb-link nkb-side__quicklink" data-nkb-side-open-tab="projects" onClick={() => openTab('projects')}>项目</Pressable>
          <Pressable className="wb-link nkb-side__quicklink" data-nkb-side-open-tab="skills" onClick={() => openTab('skills')}>技能库</Pressable>
          <Pressable className="wb-link nkb-side__quicklink" data-nkb-side-open-tab="recent" onClick={() => openTab('recent')}>最近更新</Pressable>
        </div>
      ) : null}
      <div className="nkb-side__footer">
        <Button variant="outline" size="sm" onClick={() => openWithIntent()} data-nkb-side-open="">打开知识库</Button>
      </div>
    </div>
  )
}

/* ------------------------------ slot exports ----------------------------- */

function ReaderTab(props: any) {
  const useTabInfo = typeof props?.useTabInfo === 'function' ? props.useTabInfo : () => null
  const info = useTabInfo()
  const params = info?.tab?.navigation?.params
  const paramsRel = params && typeof params.rel === 'string' ? params.rel : ''
  const navigationRevision = typeof info?.tab?.navigation?.revision === 'number' ? info.tab.navigation.revision : 0
  const [rel, setRel] = useState(paramsRel)
  const [doc, setDoc] = useState<any | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)
  const seqRef = useRef(0)

  useEffect(() => {
    if (paramsRel) setRel(paramsRel)
  }, [paramsRel, navigationRevision])

  useEffect(() => {
    if (!rel) {
      setDoc(null)
      setLoading(false)
      setError(null)
      return
    }
    let cancelled = false
    const seq = ++seqRef.current
    const ctrl = new AbortController()
    setLoading(true)
    setError(null)
    api('/document/read', { method: 'POST', body: { rel }, signal: ctrl.signal, timeoutMs: 15000 })
      .then((res) => {
        if (cancelled || seq !== seqRef.current) return
        setDoc(res)
        setLoading(false)
      })
      .catch((e) => {
        if (cancelled || seq !== seqRef.current) return
        if (isAbortError(e)) return
        setError(describeWorkbenchError(e))
        setLoading(false)
      })
    return () => {
      cancelled = true
      try { ctrl.abort() } catch { /* ignore */ }
    }
  }, [rel, reloadTick])

  const currentRel = typeof doc?.rel === 'string' ? doc.rel : rel
  // A relative Markdown link opens through the same native right-sidebar key,
  // so the tab params (and its title chip) follow the document being read.
  const openRelated = (next: string) => {
    const service = sidebarRuntime.service
    try {
      if (service && typeof service.openContent === 'function' && service.mounted?.getSnapshot?.()) {
        service.openContent(READER_KIND, { rel: next }, { key: READER_CONTENT_KEY })
        return
      }
    } catch { /* fall back to local navigation below */ }
    setRel(next)
  }
  return (
    <div className="nkb-reader-root wb-ui" data-nkb-sidebar-reader={rel}>
      <header className="nkb-reader-root__head">
        <span className="nkb-reader-root__path" title={currentRel || rel}>{currentRel || '知识库'}</span>
        <IconButton
          label="重新载入"
          icon={<IconRefreshOutlineRegular size={15} />}
          size="sm"
          onClick={() => setReloadTick((t) => t + 1)}
          disabled={loading || !rel}
          data-nkb-reader-refresh=""
        />
      </header>
      <div className="nkb-reader-root__body">
        {!rel ? (
          <EmptyState compact title="未指定文档" hint="从知识库面板选择文档后使用分屏阅读。" />
        ) : loading ? (
          <SkeletonRows rows={5} label="正在载入文档…" />
        ) : error ? (
          <Banner
            tone="error"
            role="alert"
            data-nkb-reader-error=""
            action={<Button variant="outline" size="sm" onClick={() => setReloadTick((t) => t + 1)}>重试</Button>}
          >{error}</Banner>
        ) : doc?.binary ? (
          <EmptyState compact title="二进制或非文本文件" hint="该文件无法在侧栏预览，请用本地应用打开原文件。" />
        ) : doc?.tooLarge ? (
          <EmptyState compact title="文档超过 1 MiB" hint="为避免卡顿暂不在侧栏展示，可直接用本地编辑器打开。" />
        ) : doc ? (
          <MarkdownReader
            rel={typeof doc.rel === 'string' ? doc.rel : rel}
            content={typeof doc.content === 'string' ? doc.content : ''}
            onOpenFile={openRelated}
            emptyHint="该文档暂无内容。"
          />
        ) : null}
      </div>
    </div>
  )
}

function ReaderTabTitle(props: any) {
  const useTabInfo = typeof props?.useTabInfo === 'function' ? props.useTabInfo : () => null
  const info = useTabInfo()
  const params = info?.tab?.navigation?.params
  const rel = params && typeof params.rel === 'string' ? params.rel : ''
  const name = rel ? rel.split('/').pop() : '知识库'
  return <span className="nkb-reader-title" data-nkb-reader-title={rel}>{name || '知识库'}</span>
}

export function apply(ctx: any) {
  ctx.effect(() => {
    if (typeof document === 'undefined') return () => {}
    const releaseShared = acquireSharedStyle()
    const style = document.createElement('style')
    style.setAttribute('data-plugin', 'no996-workbench-knowledge')
    style.textContent = `${css}\n${onboardingCss}\n${panelCss}`
    document.head.appendChild(style)
    return () => { style.remove(); releaseShared() }
  }, 'workbench-knowledge: scoped styles')

  const openReaderInSidebar = async (rel: string): Promise<void> => {
    const service = sidebarRuntime.service
    if (!service || typeof service.openContent !== 'function') {
      throw new Error('当前界面暂不支持右侧栏分屏阅读。')
    }
    const open = () => service.openContent(READER_KIND, { rel }, { key: READER_CONTENT_KEY })
    let mountedSession: any = undefined
    try { mountedSession = service.mounted?.getSnapshot?.() } catch { mountedSession = undefined }
    if (mountedSession) {
      try {
        open()
        return
      } catch (e) {
        throw new Error(friendlySplitOpenError(e))
      }
    }
    try { ctx.layout?.selectPanel?.(null) } catch { /* ignore */ }
    const hasSession = await waitForSidebarSession(service)
    if (!hasSession) {
      recordPendingSplitFeedback(NO_SESSION_SPLIT_MESSAGE)
      try { ctx.layout?.selectPanel?.(PANEL_KEY) } catch { /* ignore */ }
      throw new Error(NO_SESSION_SPLIT_MESSAGE)
    }
    let lastError: unknown = null
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        await waitSidebarFrame()
        if (!sidebarRuntime.service || sidebarRuntime.service !== service) {
          throw new Error('当前界面暂不支持右侧栏分屏阅读。')
        }
        open()
        return
      } catch (e) {
        lastError = e
        if (attempt < 4) await waitSidebarDelay(120)
      }
    }
    const message = friendlySplitOpenError(lastError)
    recordPendingSplitFeedback(message)
    try { ctx.layout?.selectPanel?.(PANEL_KEY) } catch { /* ignore */ }
    throw new Error(message)
  }

  ctx.effect(() => {
    return () => {
      for (const cancel of [...sidebarRuntime.pending]) {
        try { cancel() } catch { /* ignore */ }
      }
      sidebarRuntime.pending.clear()
      const service = sidebarRuntime.service
      if (!service) return
      try {
        const tabs = service.openTabs?.getSnapshot?.() ?? []
        for (const tab of tabs) {
          if (!tab || tab.kind !== READER_KIND) continue
          try { service.closeIn?.(tab.sessionId, tab.tabId) } catch { /* ignore */ }
        }
      } catch { /* ignore */ }
      setSidebarService(null)
    }
  }, 'workbench-knowledge: right sidebar reader cleanup')

  ctx.inject(['sidebarRight', 'sidebarRightTabs'], (scope: any) => {
    setSidebarService(scope.sidebarRight)
    scope.effect(() => () => {
      if (sidebarRuntime.service === scope.sidebarRight) setSidebarService(null)
    }, 'workbench-knowledge: right sidebar service presence')
    scope.effect(
      () => scope.sidebarRightTabs.register({
        id: READER_TAB_ID,
        kind: READER_KIND,
        title: () => '知识库',
        keepMounted: true,
      }),
      'workbench-knowledge: right sidebar reader type',
    )
    scope.effect(
      () => scope.slots.inject('sidebar.right.pane.tab', () => scope.slots.register({ name: 'sidebar.right.pane.tab', key: READER_TAB_ID }, ReaderTab)),
      'workbench-knowledge: right sidebar reader body',
    )
    scope.effect(
      () => scope.slots.inject('sidebar.right.pane.tab.title', () => scope.slots.register({ name: 'sidebar.right.pane.tab.title', key: READER_TAB_ID }, ReaderTabTitle)),
      'workbench-knowledge: right sidebar reader title',
    )
    scope.effect(
      () => scope.sidebarRightTabs.register({
        id: PANEL_TAB_ID,
        kind: PANEL_KIND,
        title: () => '知识库',
        keepMounted: false,
      }),
      'workbench-knowledge: right sidebar panel type',
    )
    scope.effect(
      () => scope.slots.inject('sidebar.right.pane.tab', () => scope.slots.register({ name: 'sidebar.right.pane.tab', key: PANEL_TAB_ID }, PanelTab)),
      'workbench-knowledge: right sidebar panel body',
    )
  })

  const pickDirectory = async (): Promise<string | null> => {
    try {
      const ws = (typeof ctx.get === 'function' ? ctx.get('uiWorkspace') : null) ?? ctx.uiWorkspace ?? null
      if (ws && typeof ws.pickDirectory === 'function') {
        const picked = await ws.pickDirectory()
        return typeof picked === 'string' && picked.trim() ? picked : null
      }
    } catch { /* fall back to manual path input */ }
    return null
  }

  const openPanelInRightBar = (): boolean => {
    const service = sidebarRuntime.service
    try {
      if (service && typeof service.openContent === 'function' && service.mounted?.getSnapshot?.()) {
        service.openContent(PANEL_KIND, {}, { key: PANEL_CONTENT_KEY })
        return true
      }
    } catch { /* retry after returning to the conversation below */ }
    return false
  }

  const openConversationPanel = (): boolean => {
    if (openPanelInRightBar()) return true
    // No native right-sidebar session surface is mounted (for example on the
    // workbench home). Callers such as the composer button fall back to a
    // shared SideSheet drawer instead of jumping away from the conversation.
    return false
  }

  const Panel = () => (
    <KnowledgePanel
      layout={ctx.layout}
      openInSidebar={openReaderInSidebar}
      pickDirectory={pickDirectory}
      openConversationPanel={openConversationPanel}
    />
  )
  const Sidebar = (props: any) => (
    <KnowledgeSummary
      key={String(props?.sessionId ?? 'none')}
      sessionId={props?.sessionId}
      presentation={props?.presentation}
      openPanel={openConversationPanel}
      layout={ctx.layout}
    />
  )
  const PanelTab = (props: any) => (
    <KnowledgePanelTab
      key={String(props?.sessionId ?? 'none')}
      sessionId={props?.sessionId}
      layout={ctx.layout}
      pickDirectory={pickDirectory}
    />
  )
  const ComposerButton = (props: any) => (
    <KnowledgeComposerButton
      key={String(props?.sessionId ?? 'none')}
      sessionId={props?.sessionId}
      openPanel={openConversationPanel}
      pickDirectory={pickDirectory}
      layout={ctx.layout}
    />
  )
  const SourcesTail = (props: any) => (
    <KnowledgeSourcesTail
      key={String(props?.sessionId ?? 'none')}
      sessionId={props?.sessionId}
      turn={props?.turn}
    />
  )

  ctx.effect(
    () => ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_KEY }, Panel)),
    'workbench-knowledge: main panel',
  )
  ctx.effect(
    () => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_KEY, order: 45, label: () => '知识库' }, KnowledgeGlyph)),
    'workbench-knowledge: sidebar entry',
  )
  ctx.effect(
    () => ctx.slots.inject('conversation.session.panel.section', () =>
      ctx.slots.register({ name: 'conversation.session.panel.section', id: 'no996.knowledge.summary', order: 60, label: () => '知识库' }, Sidebar),
    ),
    'workbench-knowledge: conversation sidebar summary',
  )
  ctx.effect(
    () => ctx.slots.inject('conversation.input.right', () =>
      ctx.slots.register({ name: 'conversation.input.right', id: 'no996.knowledge.toggle', order: 81, label: () => '知识库' }, ComposerButton),
    ),
    'workbench-knowledge: composer knowledge toggle',
  )
  ctx.effect(
    () => ctx.slots.inject('conversation.chat.turnTail', () =>
      ctx.slots.register({ name: 'conversation.chat.turnTail', id: 'no996.knowledge.sources', order: 85, label: () => '知识来源' }, SourcesTail),
    ),
    'workbench-knowledge: turn knowledge sources',
  )
}
