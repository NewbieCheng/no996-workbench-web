import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type UIEvent as ReactUIEvent,
} from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  AudioLines, BookOpen, Bot, Brain, ChevronDown, ChevronRight, Clapperboard, ClipboardCheck, CloudOff,
  FolderKanban, House, Images, Info, LayoutGrid, ListChecks, Maximize2, MessageCircle, MessagesSquare,
  Minimize2, Moon, Network, PanelLeftClose, PanelLeftOpen, PenLine, Plus, Puzzle, Send, Settings,
  ShieldAlert, ShieldCheck, Sparkles, Sun, Target, Users, Volume2, X, type LucideIcon,
} from 'lucide-react'
import { useTheme } from '../../../plugins/workbench-views/src/client/theme-shim.ts'
import {
  SUPER_NAV_GROUPS, SUPER_PAGES, SUPER_PREVIEW_CLASSIC_PATH, SUPER_PREVIEW_FIXTURE,
  getSuperPage, parseSuperPreviewSearch, superPagesForGroup, superPreviewSearch,
  type SpaceId, type SuperNavGroupId, type SuperPageDefinition, type SuperPageId, type WorkspaceRef,
} from './model.ts'
import {
  collectSuperPageRegistrations, resolveSuperPageContent, SUP_PREVIEW_CAPABILITIES,
  type SuperPageProps,
} from './page-contract.ts'
import { SUPER_PAGE_MODULES } from './page-registry.ts'
import {
  SUPER_RAIL_LABELS, SWB_SECONDARY_DEFAULT, SWB_SECONDARY_MAX, SWB_SECONDARY_MIN,
  clampSecondaryWidth, defaultSecondaryOpen, describeSpaceState, nextSecondaryWidth,
} from './shell-model.ts'
import {
  PREVIEW_SPACE_LABEL_MAX, activePreviewSpace, findPreviewSpace, initialPreviewSpaceState,
  previewSpaceLabelError, previewSpaceReducer, unmountBlocker,
} from './space-preview.ts'
import './super-workbench.css'

const groupIcons: Record<SuperNavGroupId, LucideIcon> = {
  home: House, chat: MessageCircle, agents: Bot, tools: LayoutGrid,
  projects: FolderKanban, memory: Brain, knowledge: BookOpen, settings: Settings,
}

const pageIcons: Record<SuperPageId, LucideIcon> = {
  index: LayoutGrid, control: Network, space: Sparkles, group: MessagesSquare, team: Users,
  roles: ClipboardCheck, architecture: Network, projects: FolderKanban, tasks: ListChecks,
  review: ClipboardCheck, chat: MessageCircle, memory: Brain, scope: Target, proposals: ListChecks,
  graph: Brain, knowledge: BookOpen, corpus: BookOpen, styles: PenLine, manuals: BookOpen,
  shelf: BookOpen, persona: Bot, archive: Users, 'product-hub': LayoutGrid, position: Target,
  titles: PenLine, 'video-script': Clapperboard, 'live-script': Clapperboard, xiaohongshu: PenLine,
  'wechat-article': PenLine, panels: LayoutGrid, 'product-images': Images, posters: Images,
  'poster-remake': Images, 'detail-page': Clapperboard, moments: MessageCircle, voice: Volume2,
  'digital-human': AudioLines, extension: Puzzle, settings: Settings, models: Bot,
  permissions: ShieldCheck, plugins: Puzzle, automations: ListChecks,
}

function groupOf(id: SuperNavGroupId) {
  return SUPER_NAV_GROUPS.find((group) => group.id === id)!
}

class ViewErrorBoundary extends Component<
  { label: string; children: ReactNode; onIndex: () => void },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    /* 预览中不让单个页面组件拖垮外壳；只呈现离线提示。 */
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="swb-placeholder" data-swb-view-error>
        <span className="swb-eyebrow">预览边界</span>
        <div className="swb-placeholder-icon"><ShieldAlert size={28} strokeWidth={1.6} /></div>
        <h2>{this.props.label}</h2>
        <p>这个页面组件在离线预览中运行失败，外壳与导航仍然可用。</p>
        <div className="swb-empty">
          <b>页面视图运行失败</b>
          <p>没有发起真实任务或写入；请页面负责人在自己的预览中排查该组件。</p>
          <button type="button" className="swb-button swb-button-primary" onClick={this.props.onIndex}>
            <LayoutGrid size={17} /> 查看页面去向
          </button>
        </div>
      </div>
    )
  }
}

/** 预览壳只持有界面状态，不请求网络、不创建会话、不伪造执行回执。 */
export default function SuperWorkbenchPreview() {
  const location = useLocation()
  const navigate = useNavigate()
  const { dark, setMode } = useTheme()
  const pageId: SuperPageId = parseSuperPreviewSearch(location.search) ?? 'control'
  const page = getSuperPage(pageId)

  const registry = useMemo(() => collectSuperPageRegistrations(SUPER_PAGE_MODULES), [])
  const registeredCount = registry.byPageId.size

  const [sectionId, setSectionId] = useState<SuperNavGroupId>(page.group)
  const [menuOpen, setMenuOpen] = useState(() => defaultSecondaryOpen(page.group))
  const [secondaryWidth, setSecondaryWidth] = useState(SWB_SECONDARY_DEFAULT)
  const [resizing, setResizing] = useState(false)
  const [focused, setFocused] = useState(false)
  const [glow, setGlow] = useState(true)
  const [spacesOpen, setSpacesOpen] = useState(false)
  const [spacePreview, dispatchSpacePreview] = useReducer(previewSpaceReducer, undefined, initialPreviewSpaceState)
  const [creatingSpace, setCreatingSpace] = useState(false)
  const [newSpaceLabel, setNewSpaceLabel] = useState('')
  const [simulateStartFailure, setSimulateStartFailure] = useState(false)
  const [spaceFormError, setSpaceFormError] = useState<string | null>(null)
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [assistantExpanded, setAssistantExpanded] = useState(false)
  const [workspaceRef, setWorkspaceRef] = useState<WorkspaceRef>(SUPER_PREVIEW_FIXTURE.workspaces[0]!.ref)
  const [drafts, setDrafts] = useState<Record<SpaceId, string>>({})
  const [notice, setNotice] = useState('当前为离线布局预览：仅界面示例，不连接执行服务、不创建会话。')
  const [visitedPages, setVisitedPages] = useState<SuperPageId[]>([pageId])
  const [overlayHost, setOverlayHost] = useState<HTMLDivElement | null>(null)

  const spaceMenuRef = useRef<HTMLDivElement>(null)
  const spaceButtonRef = useRef<HTMLButtonElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const draftRef = useRef<HTMLTextAreaElement>(null)
  const scrollMemory = useRef(new Map<string, number>())
  const dragRef = useRef<{ pointerId: number; startX: number; startWidth: number } | null>(null)
  const activeSpaceIdRef = useRef(spacePreview.activeId)

  const activeSpace = activePreviewSpace(spacePreview)
  const activeSpaceId = activeSpace.id
  activeSpaceIdRef.current = activeSpaceId
  const stateInfo = describeSpaceState(activeSpace.state)
  const pendingSwitchSpace = spacePreview.pendingSwitchTo === null ? null : findPreviewSpace(spacePreview, spacePreview.pendingSwitchTo) ?? null
  const pendingUnmountSpace = spacePreview.pendingUnmountId === null ? null : findPreviewSpace(spacePreview, spacePreview.pendingUnmountId) ?? null
  const unmountBlockedReason = pendingUnmountSpace === null ? null : unmountBlocker(spacePreview, pendingUnmountSpace.id)
  const spacesWorkspaces = SUPER_PREVIEW_FIXTURE.workspaces.filter((item) => item.spaceId === activeSpaceId)
  const activeWorkspace = spacesWorkspaces.find((item) => item.ref === workspaceRef) ?? null
  const draft = drafts[activeSpaceId] ?? ''
  const sectionGroup = groupOf(sectionId)
  const sectionPages = superPagesForGroup(sectionId)
  const scopeKey = `${activeSpaceId}::${workspaceRef}`
  const paneKey = (id: SuperPageId) => `${scopeKey}::${id}`

  useEffect(() => {
    setVisitedPages((previous) => (previous.includes(pageId) ? previous : [...previous, pageId]))
  }, [pageId])

  useEffect(() => {
    setSectionId(page.group)
  }, [page.group])

  useLayoutEffect(() => {
    const node = viewportRef.current
    if (!node) return
    node.scrollTop = scrollMemory.current.get(paneKey(pageId)) ?? 0
    // paneKey 随作用域变化，作用域切换时已清空记录；这里只跟随当前页恢复滚动。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId, scopeKey])

  useEffect(() => {
    if (!spacesOpen) return
    function onPointerDown(event: PointerEvent) {
      if (!spaceMenuRef.current?.contains(event.target as Node)) setSpacesOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setSpacesOpen(false)
      spaceButtonRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [spacesOpen])

  // 仅设计预览：用一个短定时器呈现「启动中 → 就绪 / 失败」，不创建真实实例。
  const startingSignature = spacePreview.spaces
    .filter((space) => space.state === 'starting' && space.mounted)
    .map((space) => `${space.id}:${space.failOnce ? 'fail-once' : 'ok'}`)
    .join('|')
  useEffect(() => {
    if (startingSignature.length === 0) return
    const timers = spacePreview.spaces
      .filter((space) => space.state === 'starting' && space.mounted)
      .map((space) => window.setTimeout(() => {
        const ok = !space.failOnce
        dispatchSpacePreview({ type: 'START_RESULT', id: space.id, ok })
        if (space.id === activeSpaceIdRef.current) {
          setNotice(ok
            ? `示例空间「${space.label}」已就绪（界面演示）：空工作区、无历史会话、无草稿；未启动真实实例。`
            : `示例空间「${space.label}」启动失败（界面演示）：未创建真实实例，可重新尝试启动。`)
        }
      }, 560))
    return () => { for (const timer of timers) window.clearTimeout(timer) }
    // startingSignature 捕获所有需要演示启动结果的条目；不把对象数组作为依赖，避免重排定时器。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startingSignature])

  useEffect(() => {
    if (pendingSwitchSpace === null && pendingUnmountSpace === null) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (pendingSwitchSpace !== null) dispatchSpacePreview({ type: 'CANCEL_SWITCH' })
      else dispatchSpacePreview({ type: 'CANCEL_UNMOUNT' })
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [pendingSwitchSpace, pendingUnmountSpace])

  const notify = useCallback((message: string) => setNotice(message), [])

  const openPage = useCallback((id: SuperPageId) => {
    const next = getSuperPage(id)
    setSectionId(next.group)
    setAssistantExpanded(false)
    setSpacesOpen(false)
    navigate({ pathname: SUPER_PREVIEW_CLASSIC_PATH, search: superPreviewSearch(id) }, { replace: true })
  }, [navigate])

  function resetViewSession() {
    setVisitedPages([pageId])
    scrollMemory.current.clear()
    setAssistantExpanded(false)
  }

  function chooseSpace(id: SpaceId) {
    setSpacesOpen(false)
    setCreatingSpace(false)
    if (id === activeSpaceId) return
    const next = findPreviewSpace(spacePreview, id)
    if (next === undefined) return
    if (!next.mounted) {
      setWorkspaceRef('')
      setAssistantOpen(false)
      resetViewSession()
      dispatchSpacePreview({ type: 'MOUNT_SPACE', id })
      setNotice(`正在重新挂载示例空间「${next.label}」：仅演示启动状态，不创建真实实例、不读取旧数据。`)
      return
    }
    if (activeSpace.runningTasks > 0) {
      dispatchSpacePreview({ type: 'REQUEST_SWITCH', to: id })
      setNotice(`当前空间有 ${activeSpace.runningTasks} 个任务运行中（示例）：请确认是否只切换界面视图；本预览不会停止、迁移或启动真实任务。`)
      return
    }
    applySpaceSwitch(id)
  }

  function applySpaceSwitch(id: SpaceId) {
    const next = findPreviewSpace(spacePreview, id)
    if (next === undefined || !next.mounted) return
    dispatchSpacePreview({ type: 'SWITCH_NOW', to: id })
    setWorkspaceRef(SUPER_PREVIEW_FIXTURE.workspaces.find((item) => item.spaceId === id)?.ref ?? '')
    setAssistantOpen(false)
    resetViewSession()
    setNotice(`已切换到「${next.label}」（${describeSpaceState(next.state).label}）：临时视图已切换，各空间草稿分开保存，不会带入上一空间内容。`)
  }

  function openCreateSpace() {
    setCreatingSpace(true)
    setNewSpaceLabel('')
    setSimulateStartFailure(false)
    setSpaceFormError(null)
  }

  function createPreviewSpace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const error = previewSpaceLabelError(newSpaceLabel, spacePreview.spaces)
    if (error !== null) {
      setSpaceFormError(error)
      return
    }
    const label = newSpaceLabel.trim()
    const id = `sample-preview-${spacePreview.nextNumber}`
    dispatchSpacePreview({ type: 'ADD_SPACE', label, failFirst: simulateStartFailure })
    setCreatingSpace(false)
    setSpacesOpen(false)
    setSpaceFormError(null)
    setWorkspaceRef('')
    setDrafts((previous) => ({ ...previous, [id]: '' }))
    setAssistantOpen(false)
    resetViewSession()
    setNotice(`正在准备示例空间「${label}」（界面演示）：尚未创建真实实例；成功后仍为空工作区、无历史会话。`)
  }

  function retryPreviewSpace(id: SpaceId) {
    const target = findPreviewSpace(spacePreview, id)
    if (target === undefined || target.state !== 'error') return
    setSpacesOpen(false)
    dispatchSpacePreview({ type: 'START_BEGIN', id })
    setNotice(`正在重试启动示例空间「${target.label}」（界面演示）：未创建真实实例。`)
  }

  function requestPreviewUnmount(id: SpaceId) {
    const blocker = unmountBlocker(spacePreview, id)
    if (blocker !== null) {
      setNotice(blocker)
      return
    }
    setSpacesOpen(false)
    setCreatingSpace(false)
    dispatchSpacePreview({ type: 'REQUEST_UNMOUNT', id })
    setNotice('解除挂载前请确认：不会删除示例目录、历史或草稿，也不会执行真实运行实例的关闭操作。')
  }

  function confirmPreviewUnmount() {
    const target = pendingUnmountSpace
    if (target === null || unmountBlocker(spacePreview, target.id) !== null) return
    const wasActive = target.id === activeSpaceId
    const nextState = previewSpaceReducer(spacePreview, { type: 'CONFIRM_UNMOUNT' })
    dispatchSpacePreview({ type: 'CONFIRM_UNMOUNT' })
    if (wasActive) {
      const next = activePreviewSpace(nextState)
      setWorkspaceRef(SUPER_PREVIEW_FIXTURE.workspaces.find((item) => item.spaceId === next.id)?.ref ?? '')
      setAssistantOpen(false)
      resetViewSession()
      setNotice(`已解除挂载「${target.label}」（界面演示），仅为示例元数据变更；已切换到「${next.label}」，各空间草稿未迁移。`)
    } else {
      setNotice(`已解除挂载「${target.label}」（界面演示）；未删除任何真实或示例数据。`)
    }
  }

  function chooseWorkspace(ref: WorkspaceRef) {
    if (ref === workspaceRef) return
    setWorkspaceRef(ref)
    resetViewSession()
    const target = SUPER_PREVIEW_FIXTURE.workspaces.find((item) => item.spaceId === activeSpaceId && item.ref === ref)
    setNotice(target
      ? `示例工作区已切换为「${target.label}」：不读取或写入真实文件，当前空间草稿保留。`
      : '已清除工作区选择：当前空间尚未选择工作区（示例），不会回落到个人目录。')
  }

  const setDraft = useCallback((next: string | ((previous: string) => string)) => {
    setDrafts((previous) => {
      const current = previous[activeSpaceId] ?? ''
      const value = typeof next === 'function' ? next(current) : next
      if (value === current) return previous
      return { ...previous, [activeSpaceId]: value }
    })
  }, [activeSpaceId])

  function insertRole(role: string) {
    setDraft((current) => {
      const trimmed = current.replace(/\s+$/, '')
      return trimmed ? `${trimmed} @${role} ` : `@${role} `
    })
    setAssistantOpen(true)
    setNotice(`已把 @${role} 填入共享草稿（未发送，不创建会话）。确认内容后可继续编辑。`)
  }

  function handleSend() {
    if (!draft.trim()) {
      setNotice('先写一条草稿也可以；目前尚未连接执行服务。')
      return
    }
    if (activeSpace.state !== 'ready') {
      setNotice('当前空间尚未启动（示例）：草稿保留在本地，未发送，也不会创建会话。')
      return
    }
    setNotice('草稿仍停留在界面：尚未连接 SDK，不能显示已发送。')
  }

  const openAssistant = useCallback(() => setAssistantOpen(true), [])
  const closeAssistant = useCallback(() => {
    setAssistantOpen(false)
    setAssistantExpanded(false)
  }, [])
  const expandAssistant = useCallback(() => setAssistantExpanded(true), [])
  const restoreAssistant = useCallback(() => setAssistantExpanded(false), [])

  function pickGroup(groupId: SuperNavGroupId) {
    const pages = superPagesForGroup(groupId)
    if (groupId === sectionId) {
      if (menuOpen) {
        setMenuOpen(false)
        return
      }
      setMenuOpen(true)
      if (pages.length > 0 && page.group !== groupId) openPage(pages[0]!.id)
      return
    }
    setSectionId(groupId)
    setMenuOpen(true)
    if (pages.length > 0 && page.group !== groupId) openPage(pages[0]!.id)
  }

  function onResizerPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return
    event.preventDefault()
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startWidth: secondaryWidth }
    event.currentTarget.setPointerCapture?.(event.pointerId)
    setResizing(true)
  }

  function onResizerPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    setSecondaryWidth(clampSecondaryWidth(drag.startWidth + (event.clientX - drag.startX)))
  }

  function finishResize(event: ReactPointerEvent<HTMLDivElement>) {
    if (!dragRef.current) return
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    setResizing(false)
  }

  function onResizerKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Enter') {
      event.preventDefault()
      setSecondaryWidth(SWB_SECONDARY_DEFAULT)
      return
    }
    const next = nextSecondaryWidth(secondaryWidth, event.key)
    if (next === null) return
    event.preventDefault()
    setSecondaryWidth(next)
  }

  function handleViewportScroll(event: ReactUIEvent<HTMLDivElement>) {
    scrollMemory.current.set(paneKey(pageId), event.currentTarget.scrollTop)
  }

  const assistantControls = useMemo(() => ({
    open: assistantOpen,
    expanded: assistantExpanded,
    openPanel: openAssistant,
    closePanel: closeAssistant,
    expand: expandAssistant,
    restore: restoreAssistant,
  }), [assistantOpen, assistantExpanded, openAssistant, closeAssistant, expandAssistant, restoreAssistant])

  const sharedPageProps = {
    scope: {
      spaceId: activeSpace.id,
      spaceLabel: activeSpace.label,
      spaceState: activeSpace.state,
      workspaceRef: activeWorkspace?.ref ?? null,
      workspaceLabel: activeWorkspace?.label ?? null,
      sessionRef: null,
    },
    appearance: { dark, glow },
    capabilities: SUP_PREVIEW_CAPABILITIES,
    draft,
    setDraft,
    assistant: assistantControls,
    notify,
    overlayContainer: overlayHost,
    preview: true as const,
  }

  function renderIndex() {
    return (
      <div className="swb-index" data-swb-view-count={SUPER_PAGES.length}>
        <div className="swb-section-heading">
          <div>
            <span className="swb-eyebrow">开发索引 · 仅预览可见</span>
            <p>
              共 {SUPER_PAGES.length} 个视图：{registeredCount > 0 ? `${registeredCount} 个已挂载页面组件（仍为离线预览）` : '尚无页面组件接入'}，
              其余 {SUPER_PAGES.length - registeredCount} 个保持占位。占位只验证外壳与导航，不代表业务已完成。
            </p>
          </div>
        </div>
        {registry.issues.length > 0 && (
          <div className="swb-registry-issues" role="status">
            <b>页面注册告警（{registry.issues.length}）</b>
            <ul>{registry.issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>
          </div>
        )}
        {SUPER_NAV_GROUPS.map((group) => {
          const items = SUPER_PAGES.filter((item) => item.group === group.id)
          if (items.length === 0) return null
          return (
            <section className="swb-index-group" key={group.id} aria-label={`${group.label}视图`}>
              <h3>{group.label}<small>{group.description} · {items.length}</small></h3>
              <div className="swb-index-grid">
                {items.map((item) => {
                  const Icon = pageIcons[item.id]
                  const content = resolveSuperPageContent(item, registry)
                  const status = item.id === 'index'
                    ? '开发索引'
                    : content.kind === 'registered'
                      ? '已挂载 · 离线预览'
                      : content.kind === 'missing-capabilities'
                        ? `缺少能力：${content.missing.join('、')}`
                        : '占位 · 待迁入'
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className="swb-page-tile"
                      data-page-id={item.id}
                      data-super-page-status={content.kind}
                      aria-current={item.id === pageId ? 'page' : undefined}
                      onClick={() => openPage(item.id)}
                    >
                      <span className="swb-tile-icon"><Icon size={20} strokeWidth={1.7} /></span>
                      <span className="swb-tile-copy">
                        <b>{item.label}</b>
                        <small>{item.description}</small>
                        <em className={`swb-tile-status swb-tile-${content.kind}`}>{status}</em>
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
    )
  }

  function renderPlaceholder(target: SuperPageDefinition) {
    const Icon = pageIcons[target.id]
    return (
      <div className="swb-placeholder" data-swb-placeholder={target.id}>
        <span className="swb-eyebrow">{groupOf(target.group).label} · 页面占位</span>
        <div className="swb-placeholder-icon"><Icon size={28} strokeWidth={1.6} /></div>
        <h2>这一页的内容还没有迁入</h2>
        <p>{target.label} · {target.description}</p>
        <div className="swb-empty">
          <b>{target.label} · 内容待接入</b>
          <p>{target.previewNotice}</p>
          <p className="swb-empty-note">当前仅验证外壳与导航；页面 owner 可在自己的 register.tsx 中接入组件，接入前一直保留此占位。</p>
          <button type="button" className="swb-button swb-button-primary" onClick={() => openPage('index')}>
            <LayoutGrid size={17} /> 查看页面去向
          </button>
        </div>
      </div>
    )
  }

  function renderPane(id: SuperPageId) {
    if (id === 'index') return renderIndex()
    const target = getSuperPage(id)
    const content = resolveSuperPageContent(target, registry)
    if (content.kind === 'placeholder') return renderPlaceholder(target)
    if (content.kind === 'missing-capabilities') {
      return (
        <div className="swb-placeholder" data-swb-missing-capabilities={target.id}>
          <span className="swb-eyebrow">离线预览 · 缺少能力</span>
          <div className="swb-placeholder-icon"><ShieldAlert size={28} strokeWidth={1.6} /></div>
          <h2>{target.label}</h2>
          <p>这个视图需要当前预览环境没有授予的能力，因此不会渲染，也不会模拟成功。</p>
          <div className="swb-empty">
            <b>缺少能力：{content.missing.join('、')}</b>
            <p>{target.previewNotice}</p>
            <button type="button" className="swb-button swb-button-primary" onClick={() => openPage('index')}>
              <LayoutGrid size={17} /> 查看页面去向
            </button>
          </div>
        </div>
      )
    }
    const Registration = content.registration
    const Component = Registration.component
    const props: SuperPageProps = {
      ...sharedPageProps,
      page: target,
      missingCapabilities: [],
    }
    return (
      <ViewErrorBoundary label={target.label} onIndex={() => openPage('index')}>
        <Suspense fallback={<div className="swb-view-loading" role="status">正在载入「{target.label}」视图…</div>}>
          <Component {...props} />
        </Suspense>
      </ViewErrorBoundary>
    )
  }

  function renderWorkspacePicker() {
    return (
      <div className="swb-workspace-picker">
        <label htmlFor="swb-workspace-select">工作区</label>
        <select id="swb-workspace-select" value={activeWorkspace?.ref ?? ''} onChange={(event) => chooseWorkspace(event.target.value)}>
          <option value="">尚未选择工作区</option>
          {spacesWorkspaces.map((item) => <option key={item.ref} value={item.ref}>{item.label}</option>)}
        </select>
        <small>仅改变示例范围，不读取或写入真实目录；与空间、项目分别命名。</small>
      </div>
    )
  }

  function renderAssistant() {
    return (
      <aside
        className={`swb-assistant ${assistantExpanded ? 'swb-assistant-expanded' : ''}`}
        aria-label="AI 对话侧栏"
        data-swb-assistant-state={assistantExpanded ? 'expanded' : 'open'}
      >
        <div className="swb-assistant-inner">
          <div className="swb-assistant-heading">
            <div><span className="swb-eyebrow">全局助手 · 离线草稿</span><b>AI 对话</b></div>
            <div className="swb-assistant-controls">
              <button
                type="button"
                className="swb-icon-button"
                onClick={() => setAssistantExpanded((value) => !value)}
                aria-label={assistantExpanded ? '还原助手宽度' : '放大助手'}
                aria-pressed={assistantExpanded}
                title={assistantExpanded ? '还原到右侧栏' : '放大助手面板'}
              >
                {assistantExpanded ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
              </button>
              <button type="button" className="swb-icon-button" onClick={closeAssistant} aria-label="关闭助手" title="关闭助手">
                <X size={17} />
              </button>
            </div>
          </div>
          <div className="swb-assistant-context">
            <span className="swb-assistant-scope">
              <span className={`swb-status-dot swb-tone-${stateInfo.tone}`} aria-hidden="true" />
              {activeSpace.label} · {stateInfo.label}
            </span>
            <span className="swb-assistant-scope"><FolderKanban size={13} /> {activeWorkspace?.label ?? '尚未选择工作区'}</span>
          </div>
          {activeSpace.state !== 'ready' && (
            <div className="swb-assistant-offline" role="status">
              <Info size={15} /> 当前空间「{stateInfo.label}」：只能保留本地草稿，不能开启或发送会话。
            </div>
          )}
          <div className="swb-assistant-empty">
            <span className="swb-orb"><MessageCircle size={23} /></span>
            <b>没有历史会话</b>
            <p>先把想法写在草稿里。主会话与右侧助手共用同一条草稿，切换页面、放大或还原都不会清空。</p>
            <small>当前没有可用的发送端口，输入只保存在本页内存，刷新即清空。</small>
          </div>
          <div className="swb-compose">
            <textarea
              ref={draftRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              aria-label="助手草稿"
              placeholder="交给总指挥，或 @ 指定岗位…（草稿不会发送）"
              rows={assistantExpanded ? 4 : 2}
            />
            <div className="swb-compose-foot">
              <button
                type="button"
                className="swb-plus"
                onClick={() => {
                  setDraft((current) => (current.endsWith('@') ? current : `${current}${current && !/\s$/.test(current) ? ' ' : ''}@`))
                  draftRef.current?.focus()
                }}
                aria-label="插入提及"
                title="插入 @ 提及"
              >
                <Plus size={17} />
              </button>
              <span className="swb-compose-hint">{draft ? `${draft.length} 字 · 草稿未发送` : '草稿只保存在本页'}</span>
              <div className="swb-toolbar-spacer" />
              <span className="swb-compose-offline">未连接 SDK</span>
              <button type="button" className="swb-send" onClick={handleSend} aria-label="发送（未接入）" title="未连接发送通道，只能保留草稿">
                <Send size={15} />
              </button>
            </div>
          </div>
        </div>
      </aside>
    )
  }

  return (
    <div
      className={[
        'swb',
        menuOpen && !focused ? 'swb-menu-open' : 'swb-menu-closed',
        focused ? 'swb-focused' : '',
        resizing ? 'swb-resizing' : '',
        assistantExpanded ? 'swb-assistant-is-expanded' : '',
      ].filter(Boolean).join(' ')}
      data-super-workbench-preview
      data-swb-glow={glow ? 'on' : 'off'}
      data-swb-theme={dark ? 'dark' : 'light'}
      data-swb-space-state={activeSpace.state}
      data-swb-page={pageId}
    >
      <header className="swb-topbar">
        <Link
          to={{ pathname: SUPER_PREVIEW_CLASSIC_PATH, search: superPreviewSearch('control') }}
          className="swb-brand"
          aria-label="不加班超级工作台 · 返回平面指挥"
        >
          <img src={`${import.meta.env.BASE_URL}brand/logo-symbol-color.svg`} alt="" />
          <b>不加班超级工作台</b>
        </Link>
        <span className="swb-badge">布局预览</span>
        <button type="button" className="swb-index-button" onClick={() => openPage('index')} aria-label="全部页面" title="全部页面（开发索引）">
          <LayoutGrid size={17} /><span className="swb-chip-text">全部页面</span>
          <span className="swb-count-badge" aria-hidden="true">{SUPER_PAGES.length}</span>
        </button>
        <div className="swb-space-switcher" ref={spaceMenuRef}>
          <button
            ref={spaceButtonRef}
            type="button"
            className={`swb-space-button ${spacesOpen ? 'swb-open' : ''}`}
            onClick={() => setSpacesOpen((value) => !value)}
            aria-expanded={spacesOpen}
            aria-label={`工作空间：${activeSpace.label}，${stateInfo.label}`}
            title="切换工作空间（示例）"
          >
            <span className={`swb-status-dot swb-tone-${stateInfo.tone}`} aria-hidden="true" />
            <span className="swb-space-label">{activeSpace.label}</span>
            <span className="swb-space-state swb-space-state-full">{stateInfo.label}</span>
            <span className="swb-space-state swb-space-state-short">{stateInfo.shortLabel}</span>
            <ChevronDown size={15} className={spacesOpen ? 'swb-rotate' : ''} />
          </button>
          {spacesOpen && (
            <div className="swb-popover" role="dialog" aria-label="切换工作空间">
              <small>工作空间 · 各空间数据相互隔离（示例）</small>
              {spacePreview.spaces.map((space) => {
                const info = describeSpaceState(space.state)
                const picked = space.id === activeSpace.id
                return (
                  <button
                    key={space.id}
                    type="button"
                    className={`${picked ? 'swb-picked' : ''}${!space.mounted ? ' swb-unmounted' : ''}`.trim()}
                    aria-pressed={picked}
                    onClick={() => chooseSpace(space.id)}
                  >
                    <span className="swb-popover-row">
                      <span className={`swb-status-dot swb-tone-${space.mounted ? info.tone : 'idle'}`} aria-hidden="true" />
                      <b>{space.label}</b>
                      {space.runningTasks > 0 && <span className="swb-space-task-count">{space.runningTasks} 任务·示例</span>}
                    </span>
                    <small>{space.mounted ? info.label : '已解除挂载 · 示例（点击重新挂载）'}{picked ? ' · 当前空间' : ''}</small>
                  </button>
                )
              })}
              {activeSpace.state === 'error' && (
                <div className="swb-space-error" role="alert">
                  <ShieldAlert size={15} aria-hidden="true" />
                  <div>
                    <b>示例空间未能就绪</b>
                    <small>{activeSpace.failure ?? '没有可用的示例实例。'}</small>
                    <button type="button" onClick={() => retryPreviewSpace(activeSpace.id)}>重试启动（示例）</button>
                  </div>
                </div>
              )}
              {creatingSpace ? (
                <form className="swb-space-create" onSubmit={createPreviewSpace}>
                  <b>新建空空间（设计预览）</b>
                  <small>只新增此页内存中的示例；不会创建目录、启动实例或读取旧数据。</small>
                  <label htmlFor="swb-new-space-name">空间名称</label>
                  <input
                    id="swb-new-space-name"
                    value={newSpaceLabel}
                    maxLength={PREVIEW_SPACE_LABEL_MAX + 8}
                    placeholder="例如：新品筹备"
                    autoComplete="off"
                    aria-invalid={spaceFormError !== null}
                    aria-describedby={spaceFormError === null ? undefined : 'swb-new-space-error'}
                    onChange={(event) => {
                      setNewSpaceLabel(event.target.value)
                      if (spaceFormError !== null) setSpaceFormError(null)
                    }}
                  />
                  {spaceFormError !== null && <span id="swb-new-space-error" className="swb-space-form-error" role="alert">{spaceFormError}</span>}
                  <label className="swb-space-check">
                    <input type="checkbox" checked={simulateStartFailure} onChange={(event) => setSimulateStartFailure(event.target.checked)} />
                    <span>首次启动失败，演示重试（可选）</span>
                  </label>
                  <div className="swb-space-form-actions">
                    <button type="button" onClick={() => { setCreatingSpace(false); setSpaceFormError(null) }}>取消</button>
                    <button type="submit" className="swb-space-create-submit"><Plus size={14} aria-hidden="true" />创建示例空间</button>
                  </div>
                </form>
              ) : (
                <button type="button" className="swb-popover-action" onClick={openCreateSpace}>
                  <Plus size={16} /> 新建空空间（设计预览）
                </button>
              )}
              <div className="swb-space-admin" role="group" aria-label="当前空间管理（设计预览）">
                <button
                  type="button"
                  disabled={unmountBlocker(spacePreview, activeSpace.id) !== null}
                  title={unmountBlocker(spacePreview, activeSpace.id) ?? '解除当前空间的界面挂载，不删除数据'}
                  onClick={() => requestPreviewUnmount(activeSpace.id)}
                >
                  <ShieldAlert size={14} aria-hidden="true" />解除挂载当前空间（示例）
                </button>
                <small>仅改变此页的演示挂载关系；不停止任务、不删文件或草稿。</small>
              </div>
              <small className="swb-popover-foot">仅切换界面示例，不启动真实实例，不读取个人目录或旧工作台数据。</small>
            </div>
          )}
        </div>
        <div className="swb-toolbar-spacer" />
        <div className="swb-topbar-actions">
          <button type="button" className="swb-chip-button" onClick={() => openPage('review')} aria-label="待我审核" title="待我审核（离线示例）">
            <ClipboardCheck size={17} /><span className="swb-chip-text">待我审核</span>
          </button>
          <button
            type="button"
            className={`swb-chip-button ${glow ? 'swb-active' : ''}`}
            onClick={() => setGlow((value) => !value)}
            aria-pressed={glow}
            aria-label={glow ? '关闭炫光' : '开启炫光'}
            title={glow ? '关闭炫光背景' : '开启炫光背景'}
          >
            <Sparkles size={17} /><span className="swb-chip-text">炫光</span>
          </button>
          <button
            type="button"
            className="swb-icon-button"
            onClick={() => setMode(dark ? 'light' : 'dark')}
            aria-label={dark ? '切换浅色主题' : '切换深色主题'}
            title={dark ? '切换浅色主题' : '切换深色主题'}
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            type="button"
            className={`swb-chip-button ${assistantOpen ? 'swb-active' : ''}`}
            onClick={() => {
              if (assistantOpen) closeAssistant()
              else setAssistantOpen(true)
            }}
            aria-label="AI 对话"
            aria-pressed={assistantOpen}
            title="AI 对话（本地草稿预览）"
          >
            <MessageCircle size={17} /><span className="swb-chip-text">AI 对话</span>
          </button>
          <button
            type="button"
            className="swb-icon-button"
            onClick={() => setFocused((value) => !value)}
            aria-label={focused ? '退出专注视图' : '专注视图'}
            aria-pressed={focused}
            title={focused ? '退出专注视图' : '专注视图（收起左侧导航）'}
          >
            {focused ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
        </div>
      </header>

      <div className="swb-body">
        {!focused && (
          <nav className="swb-rail" aria-label="一级导航">
            {SUPER_NAV_GROUPS.map((group) => {
              const Icon = groupIcons[group.id]
              const selected = group.id === sectionId
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => pickGroup(group.id)}
                  className={[
                    selected ? 'swb-selected' : '',
                    group.id === 'settings' ? 'swb-rail-settings' : '',
                    superPagesForGroup(group.id).length === 0 ? 'swb-rail-empty' : '',
                  ].filter(Boolean).join(' ')}
                  aria-current={selected ? 'page' : undefined}
                  title={group.description}
                >
                  <Icon size={21} strokeWidth={1.7} /><span>{SUPER_RAIL_LABELS[group.id]}</span>
                </button>
              )
            })}
          </nav>
        )}

        {!focused && menuOpen && (
          <div
            className={`swb-sidebar ${resizing ? 'swb-sidebar-resizing' : ''}`}
            style={{ '--swb-menu-w': `${secondaryWidth}px` } as CSSProperties}
            data-swb-secondary-width={secondaryWidth}
          >
            <aside className="swb-menu" aria-label={`${sectionGroup.label}二级导航`}>
              <div className="swb-menu-heading">
                <div><b>{sectionGroup.label}</b><small>{sectionGroup.description}</small></div>
                <button type="button" className="swb-menu-collapse" onClick={() => setMenuOpen(false)} aria-label="收起二级导航" title="收起二级导航">
                  <PanelLeftClose size={18} />
                </button>
              </div>

              {(sectionGroup.id === 'chat' || sectionGroup.id === 'projects') && renderWorkspacePicker()}

              {sectionPages.length > 0 && (
                <div className="swb-menu-list">
                  {sectionPages.map((item) => {
                    const Icon = pageIcons[item.id]
                    const selected = item.id === pageId
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`swb-menu-item ${selected ? 'swb-selected' : ''}`}
                        onClick={() => openPage(item.id)}
                        aria-current={selected ? 'page' : undefined}
                      >
                        <Icon size={17} strokeWidth={1.7} /><span>{item.label}</span>
                      </button>
                    )
                  })}
                </div>
              )}

              {sectionPages.length === 0 && (
                <div className="swb-group-empty">
                  <p>这个分组当前没有独立视图。可以打开全部页面查看 43 个视图去向。</p>
                  <button type="button" className="swb-menu-item" onClick={() => openPage('index')}>
                    <LayoutGrid size={17} strokeWidth={1.7} /><span>全部页面</span><ChevronRight size={14} className="swb-item-arrow" />
                  </button>
                </div>
              )}

              {sectionGroup.id === 'chat' && (
                <div className="swb-session-preview">
                  <small className="swb-menu-label">会话列表</small>
                  <div className="swb-session-empty"><MessagesSquare size={16} /><span>当前工作区还没有历史会话</span></div>
                  <p className="swb-menu-note">
                    {activeSpace.state === 'ready'
                      ? '首次使用可以从空会话起草；示例消息不会写入真实历史。'
                      : '空间尚未启动（示例），只能查看本地草稿，不能开启会话。'}
                  </p>
                </div>
              )}

              {(sectionGroup.id === 'home' || sectionGroup.id === 'agents') && (
                <>
                  <small className="swb-menu-label">岗位快捷入口</small>
                  <p className="swb-menu-note">点击岗位把 @岗位 填入共享草稿，不会直接发出任务或创建会话。</p>
                  <div className="swb-role-chips">
                    {['运营策划', '视觉设计', '视频制作', '数据分析'].map((role) => (
                      <button key={role} type="button" className="swb-role-chip" onClick={() => insertRole(role)}>
                        @ {role}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <div className="swb-menu-foot">
                <span>示例仅保存在本页 · 刷新即清空</span>
                <span>拖动右缘调宽 · 双击/Enter 复位</span>
              </div>
            </aside>

            <div
              className="swb-resizer"
              role="separator"
              aria-orientation="vertical"
              aria-label="调整二级导航宽度"
              aria-valuemin={SWB_SECONDARY_MIN}
              aria-valuemax={SWB_SECONDARY_MAX}
              aria-valuenow={secondaryWidth}
              title="拖动调整二级导航宽度 · 双击复位 · 方向键微调"
              tabIndex={0}
              onPointerDown={onResizerPointerDown}
              onPointerMove={onResizerPointerMove}
              onPointerUp={finishResize}
              onPointerCancel={finishResize}
              onDoubleClick={() => setSecondaryWidth(SWB_SECONDARY_DEFAULT)}
              onKeyDown={onResizerKeyDown}
            >
              <span className="swb-resizer-grip" aria-hidden="true" />
              {resizing && <span className="swb-resizer-value" aria-hidden="true">{secondaryWidth}px</span>}
            </div>
          </div>
        )}

        <div className="swb-workspace">
          {!focused && !menuOpen && (
            <button type="button" className="swb-reopen-menu" onClick={() => setMenuOpen(true)} aria-label="展开二级导航" title="展开二级导航">
              <PanelLeftOpen size={17} />
            </button>
          )}

          <main className={`swb-main ${assistantExpanded ? 'swb-main-covered' : ''}`} aria-hidden={assistantExpanded || undefined}>
            <div className="swb-main-heading">
              <div className="swb-heading-copy">
                <span className="swb-eyebrow">
                  {page.group === 'home' ? '总控台' : groupOf(page.group).label} · {page.id === 'index' ? '开发索引' : '离线预览'}
                </span>
                <h1>{page.label}</h1>
              </div>
              <div className="swb-heading-actions">
                <span className="swb-connection" title="当前预览不连接任何执行服务">
                  <CloudOff size={14} /> 离线预览 · 未连接执行服务
                </span>
              </div>
            </div>
            <div className="swb-notice" role="status" aria-live="polite">
              <Info size={15} /><span>{notice}</span>
            </div>
            <div className="swb-viewport" ref={viewportRef} onScroll={handleViewportScroll}>
              {visitedPages.map((id) => {
                const item = getSuperPage(id)
                return (
                  <section
                    key={`${scopeKey}::${id}`}
                    className="swb-view-pane"
                    data-swb-page-pane={id}
                    hidden={id !== pageId}
                    aria-label={item.label}
                  >
                    {renderPane(id)}
                  </section>
                )
              })}
            </div>
          </main>

          {assistantOpen && renderAssistant()}
          {pendingSwitchSpace !== null && (
            <div
              className="swb-space-confirm-layer"
              role="presentation"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) dispatchSpacePreview({ type: 'CANCEL_SWITCH' })
              }}
            >
              <div
                className="swb-space-confirm"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="swb-switch-task-title"
                aria-describedby="swb-switch-task-desc"
              >
                <span className="swb-confirm-icon" aria-hidden="true"><ShieldAlert size={20} /></span>
                <div>
                  <h2 id="swb-switch-task-title">当前空间有任务运行中（示例）</h2>
                  <p id="swb-switch-task-desc">
                    「{activeSpace.label}」显示 {activeSpace.runningTasks} 个运行中任务。切换到「{pendingSwitchSpace.label}」只改变界面视图，
                    不会停止、迁移或重新启动任务；两个空间的草稿继续分开保存。这里没有真实执行。
                  </p>
                  <div className="swb-confirm-actions">
                    <button type="button" autoFocus onClick={() => dispatchSpacePreview({ type: 'CANCEL_SWITCH' })}>留在当前空间</button>
                    <button type="button" className="swb-confirm-primary" onClick={() => applySpaceSwitch(pendingSwitchSpace.id)}>仅切换视图（演示）</button>
                  </div>
                </div>
              </div>
            </div>
          )}
          {pendingUnmountSpace !== null && (
            <div
              className="swb-space-confirm-layer"
              role="presentation"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) dispatchSpacePreview({ type: 'CANCEL_UNMOUNT' })
              }}
            >
              <div
                className="swb-space-confirm"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="swb-unmount-title"
                aria-describedby="swb-unmount-desc"
              >
                <span className="swb-confirm-icon" aria-hidden="true"><ShieldAlert size={20} /></span>
                <div>
                  <h2 id="swb-unmount-title">解除挂载「{pendingUnmountSpace.label}」？（示例）</h2>
                  <p id="swb-unmount-desc">
                    {pendingUnmountSpace.runningTasks > 0
                      ? `此空间显示 ${pendingUnmountSpace.runningTasks} 个运行中任务。解除挂载仅改变当前工作台的界面挂载关系，本预览不会停止任务、关闭进程或删除文件；真实环境需先确认任务去向。`
                      : '解除挂载仅取消当前工作台与该空间的界面关联，不删除空间目录、历史或草稿，也不会关闭真实运行实例。'}
                    {unmountBlockedReason !== null ? ` ${unmountBlockedReason}` : ' 确认后会自动切换到另一个已挂载示例空间。'}
                  </p>
                  <div className="swb-confirm-actions">
                    <button type="button" autoFocus onClick={() => dispatchSpacePreview({ type: 'CANCEL_UNMOUNT' })}>不解除，保留挂载</button>
                    <button
                      type="button"
                      className="swb-confirm-primary"
                      disabled={unmountBlockedReason !== null}
                      onClick={confirmPreviewUnmount}
                    >
                      确认解除挂载（演示）
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
          <div className="swb-overlay-host" ref={setOverlayHost} />
        </div>
      </div>

      <footer className="swb-preview-footer">
        <span className="swb-footer-copy"><CloudOff size={13} /> 设计预览 · 纯离线 · 不创建会话、不发送任务、不写入真实数据</span>
        <span className="swb-footer-right">
          <span className="swb-footer-meta">二级栏 {!focused && menuOpen ? `${secondaryWidth}px` : '已收起'} · {SUPER_PAGES.length} 视图</span>
          <Link to={SUPER_PREVIEW_CLASSIC_PATH}>退出预览，回到现有工作台</Link>
        </span>
      </footer>
    </div>
  )
}
