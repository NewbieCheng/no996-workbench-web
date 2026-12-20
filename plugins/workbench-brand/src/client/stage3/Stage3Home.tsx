import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowUp, Boxes, Check, ChevronDown, FileText, Image as ImageIcon, Layers, MessagesSquare, MoreHorizontal, Network, Paperclip, Plus, ShieldCheck, Users, X, Zap } from 'lucide-react'
import type { NativeChatDockHandle } from '../chat/controller.ts'
import { getTeamProjection, readRootSessions, startTeamRoot, teamRootKey, type NativeMember, type SessionSummaryLite } from './api.ts'
import { buildNativeTeam, previewTeam } from './nativeTeam.ts'
import { initializeTeam, directMemberPrompt } from './api.ts'
import { TEAM_ARCHITECTURES, type TeamArchitecture } from '../../../../../shared/team-architectures.ts'
import { TEAM_LEAD_PRESET } from '../../../../../shared/team-presets.ts'
import { Stage3Island } from './Stage3Island.tsx'
import { BoardCanvas } from './boardCanvas.tsx'
import { RoleDetail } from './boardDetail.tsx'
import { GroupWork, TeamWork } from './groupWork.tsx'
import { PAGE_TABS, openBusinessPage } from './boardEntries.ts'
import { getProviderOverview, providerStatuses } from './providers-api.ts'
import boardCss from './board.css'
import groupCss from './group.css'

const modes = [
  ['group', '工作群', MessagesSquare], ['plane', '平面指挥', Network],
  ['island', '3D 空间', Boxes], ['team', '我的团队', Users],
] as const
export type Stage3Mode = typeof modes[number][0]
export type NativeChatDockLike = Pick<NativeChatDockHandle, 'open' | 'close' | 'getSnapshot'> & {
  subscribe?: NativeChatDockHandle['subscribe']
}
const ARCH_ICONS = {
  quick: Zap,
  parallel: Layers,
  delivery: ShieldCheck,
} as const

export interface Stage3HomeProps {
  openConversation: () => void
  openPlugins: () => void
  sessions?: any
  sessionStatus?: { getSnapshot(): ReadonlyMap<string, {running?: boolean}>; subscribe(listener: () => void): () => void }
  uiWorkspace?: { openSession?: (target: string | { parentSessionId: string; childSessionId: string; mode: 'continuable' }) => void } | null
  chatDock?: NativeChatDockLike | null
  spaceId?: string | null
}

type Projection = Awaited<ReturnType<typeof getTeamProjection>>
type Transfer = { from: string; to: string; seq: number; taskId: string; label: string }
const describe = (e: unknown) => e instanceof TypeError && /fetch|network/i.test(e.message)
  ? '工作台连接中断，请在恢复后核对任务。' : e instanceof Error ? e.message : String(e)

function readPlan(key: string): TeamArchitecture | undefined {
  try {
    const id = localStorage.getItem(key)
    if (id === 'quick' || id === 'parallel' || id === 'delivery') return id
  } catch { /* Storage is optional for previews. */ }
}

/** One exact native root per selection. Keep only the pointer, never a second task board. */
export function Stage3Home({ sessions, sessionStatus, uiWorkspace, chatDock, spaceId, openPlugins }: Stage3HomeProps) {
  const pin = teamRootKey(spaceId)
  const [root, setRoot] = useState(() => {
    try { return localStorage.getItem(pin) || '' } catch { return '' }
  })
  const [roots, setRoots] = useState<SessionSummaryLite[]>([])
  const [mode, setMode] = useState<Stage3Mode>('island')
  const [defaultPlan, setDefaultPlan] = useState<TeamArchitecture>(() => readPlan(`${pin}:default`) ?? 'parallel')
  const [plan, setPlan] = useState<TeamArchitecture>(() => readPlan(`${pin}:plan:${root}`) ?? defaultPlan)
  const [quickKind, setQuickKind] = useState<'text' | 'image'>('text')
  const [targetId, setTargetId] = useState('')
  const [running, setRunning] = useState<string[]>([])
  const [dispatchError, setDispatchError] = useState('')
  const [fresh, setFresh] = useState(false)
  const [projection, setProjection] = useState<Projection | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [starting, setStarting] = useState(false)
  const [loading, setLoading] = useState(false)
  const [panel, setPanel] = useState(false)
  const [selected, select] = useState('lead')
  const [detail, setDetail] = useState(false)
  const [transfer, setTransfer] = useState<Transfer>()
  const [reduced, setReduced] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  const focusRef = useRef<HTMLElement | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelTrigger = useRef<HTMLButtonElement>(null)
  const moreRef = useRef<HTMLDivElement>(null)
  const modeMenuRef = useRef<HTMLDivElement>(null)
  const promptRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const [moreOpen, setMoreOpen] = useState(false)
  const [modeMenuOpen, setModeMenuOpen] = useState(false)
  const [promptText, setPromptText] = useState('')
  const [openStyle, setOpenStyle] = useState<'float' | 'dock'>('float')
  const [chatDockOpen, setChatDockOpen] = useState(() => (chatDock?.getSnapshot().mode ?? 'closed') !== 'closed')

  useEffect(() => {
    if (!chatDock) { setChatDockOpen(false); return undefined }
    const sync = () => setChatDockOpen(chatDock.getSnapshot().mode !== 'closed')
    sync()
    return chatDock.subscribe?.(sync)
  }, [chatDock])
  const [availableModels, setAvailableModels] = useState<Array<{ key: string; name: string; providerId: string; id: string }>>([])
  const [selectedModelKey, setSelectedModelKey] = useState(() => {
    try { return localStorage.getItem('no996.stage3.model.v1') || '' } catch { return '' }
  })
  const [modelsLoaded, setModelsLoaded] = useState(false)

  useEffect(() => {
    let active = true
    getProviderOverview()
      .then((overview) => {
        if (!active) return
        const flat: Array<{ key: string; name: string; providerId: string; id: string }> = []
        for (const status of providerStatuses(overview)) {
          for (const m of status.models) {
            flat.push({ key: `${m.providerId}:${m.id}`, name: m.name || m.id, providerId: m.providerId, id: m.id })
          }
        }
        setAvailableModels(flat)
        setSelectedModelKey((prev) => {
          if (prev && flat.some((m) => m.key === prev)) return prev
          const first = flat[0]?.key ?? ''
          try { if (first) localStorage.setItem('no996.stage3.model.v1', first) } catch { /* ignore */ }
          return first
        })
      })
      .catch(() => {
        if (active) setAvailableModels([])
      })
      .finally(() => {
        if (active) setModelsLoaded(true)
      })
    return () => { active = false }
  }, [])

  const hasModel = availableModels.length > 0 && availableModels.some((m) => m.key === selectedModelKey)
  const [attachments, setAttachments] = useState<Array<{ id: string; name: string; size: number; isImage: boolean; previewUrl?: string }>>([])
  const [dragOver, setDragOver] = useState(false)

  const previews = useRef(new Set<string>())
  useEffect(() => () => { for (const url of previews.current) URL.revokeObjectURL(url) }, [])

  function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  function addFiles(files: FileList | File[]) {
    const list = Array.from(files)
    if (list.length === 0) return
    const added = list.map((file) => {
        const isImage = file.type.startsWith('image/')
        const previewUrl = isImage ? URL.createObjectURL(file) : undefined
        if (previewUrl) previews.current.add(previewUrl)
        return {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name || (isImage ? '图片' : '附件'),
          size: file.size,
          isImage,
          previewUrl,
        }
    })
    setAttachments(prev => [...prev, ...added])
  }

  function removeAttachment(id: string) {
    const url = attachments.find(item => item.id === id)?.previewUrl
    if (url) { URL.revokeObjectURL(url); previews.current.delete(url) }
    setAttachments(prev => prev.filter(item => item.id !== id))
  }
  const alive = useRef(true)
  const busy = useRef(false)
  const request = useRef<AbortController | null>(null)
  const sequence = useRef(0)
  const previous = useRef<Projection | null>(null)
  const members = projection?.members ?? []
  const tasks = projection?.tasks ?? []
  const { template: liveTemplate, boundMembers, bindings } = useMemo(
    () => buildNativeTeam(projection ? root : '', projection?.members ?? [], projection?.tasks ?? [], projection?.agentPreset, running), [root, projection, running],
  )
  const occupied = members.length > 0 || tasks.length > 0
  const preview = useMemo(() => previewTeam(plan, quickKind), [plan, quickKind])
  const template = mode === 'plane' && (fresh || !occupied && (!root || projection?.agentPreset === TEAM_LEAD_PRESET)) ? preview : liveTemplate
  const targetMember = members.find(m => m.id === targetId && m.mode === 'continuable')
  const roles = template.roles
  const role = roles.find(item => item.id === selected) ?? roles[0]
  const member = role && template !== preview ? boundMembers[role.id] : undefined
  const enabled = projection?.enabled === true
  const state = error ? 'error' : !root ? 'unbound' : !projection ? 'loading' : enabled ? 'ready' : 'disabled'

  useLayoutEffect(() => {
    alive.current = true
    const style = document.createElement('style')
    style.textContent = boardCss + '\n' + groupCss
    document.head.appendChild(style)
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(motion.matches)
    sync()
    motion.addEventListener('change', sync)
    return () => {
      alive.current = false
      request.current?.abort()
      style.remove()
      motion.removeEventListener('change', sync)
    }
  }, [])

  useEffect(() => {
    const sync = () => {
      setRoots(readRootSessions(sessions))
      const rows = sessions?.list?.getSnapshot?.()?.byId ?? {}
      const ids = new Set(Object.keys(rows).filter(id => rows[id]?.running === true))
      sessionStatus?.getSnapshot().forEach((status, id) => {
        if (status.running === true) ids.add(id)
        else if (status.running === false) ids.delete(id)
      })
      setRunning([...ids])
    }
    sync()
    const stopList = sessions?.list?.subscribe?.(sync)
    const stopStatus = sessionStatus?.subscribe(sync)
    return () => { stopList?.(); stopStatus?.() }
  }, [sessions, sessionStatus])

  const refresh = useCallback(async () => {
    if (!root || busy.current || request.current) return
    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    try {
      const next = await getTeamProjection(root, controller.signal, previous.current?.members)
      if (controller.signal.aborted) return
      // Transfer only on an actual reassignment or a completed dependency followed by a claim.
      const before = previous.current
      if (before?.enabled && next.enabled) {
        const prior = new Map(before.tasks.map(task => [task.id, task]))
        const finished = new Set(next.tasks.filter(task => task.status === 'completed').map(task => task.id))
        const known = new Map(next.members.map(m => [m.id, m.label || m.name || '成员']))
        known.set(root, '主管')
        for (const task of next.tasks) {
          const old = prior.get(task.id)
          const source = old?.blockedBy?.map(id => prior.get(id)).find(item => item?.ownerId && item.status !== 'completed' && finished.has(item.id))
          const from = old?.ownerId ?? source?.ownerId, to = task.ownerId
          if (!from || !to || from === to || !known.has(from) || !known.has(to)) continue
          setTransfer({ from, to, taskId: task.id, seq: ++sequence.current, label: `${known.get(from)} → ${known.get(to)}` })
          break
        }
      } else setTransfer(undefined)
      previous.current = next
      setProjection(next)
      setError('')
    } catch (e) {
      if (!controller.signal.aborted) { previous.current = null; setError(describe(e)); setProjection(null); setTransfer(undefined) }
    } finally {
      if (request.current === controller) { request.current = null; setLoading(false) }
    }
  }, [root])

  useEffect(() => {
    if (!root) return
    void refresh()
    const resume = () => { if (!document.hidden) void refresh() }
    const timer = setInterval(resume, 4000)
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('online', resume)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', resume); window.removeEventListener('online', resume) }
  }, [root, refresh])

  useEffect(() => {
    if (!transfer) return
    const timer = setTimeout(() => setTransfer(undefined), 4000)
    return () => clearTimeout(timer)
  }, [transfer])

  function remember(id: string) {
    if (alive.current) {
      request.current?.abort()
      request.current = null
      previous.current = null
      setRoot(id); setLoading(false); setError(''); setNotice(''); setProjection(null)
      setTransfer(undefined); setDetail(false); select('lead'); setPanel(false)
      setDispatchError(''); setTargetId(''); setFresh(false)
    }
    if (id) localStorage.setItem(pin, id)
    else localStorage.removeItem(pin)
  }

  function openChat(id: string, child?: NativeMember) {
    if (!id) return
    if (child && child.mode !== 'continuable') { setNotice('此成员不支持续聊，请在主管对话中查看结果。'); return }
    const target = child ? { parentSessionId: id, childSessionId: child.id, mode: 'continuable' as const } : id
    try {
      if (chatDock) chatDock.open({ target, presentation: openStyle, label: child ? child.name || child.label || '成员' : '团队主管' })
      else if (uiWorkspace?.openSession) uiWorkspace.openSession(target)
      else setNotice('当前环境无法打开指定会话。')
    } catch (e) { setNotice(describe(e)) }
  }

  async function start(instruction = '') {
    if (busy.current) return
    busy.current = true
    setStarting(true); setError(''); setNotice(''); setDispatchError('')
    request.current?.abort(); request.current = null; setLoading(false)
    try {
      const run = async () => {
        if (!alive.current) return
        // Another tab may already have created the root while this tab was waiting.
        const pinned = localStorage.getItem(pin) || ''
        if (pinned !== root) throw new Error('其他窗口已切换工作群，请刷新后确认。')
        const result = await startTeamRoot(fresh && instruction ? '' : root, remember)
        if (!alive.current || !instruction) return result
        const { rootId, projection: current } = result
        if (current.agentPreset !== TEAM_LEAD_PRESET || current.members.length || current.tasks.length) {
          throw new Error('此会话不是空白主管会话。请选择「新一轮」或直接与成员续聊。')
        }
        const receipt = await initializeTeam(rootId, plan, instruction, quickKind)
        try { localStorage.setItem(`${pin}:plan:${rootId}`, plan) } catch { /* Host data remains authoritative. */ }
        if (!alive.current) return
        setPromptText(''); setNotice(`已受理 ${receipt.taskIds.length} 项任务，可在工作群查看进度。`)
        return { ...result, projection: await getTeamProjection(rootId) }
      }
      const result = navigator.locks ? await navigator.locks.request(pin, run) : await run()
      if (!result || !alive.current) return
      previous.current = result.projection
      setProjection(result.projection)
      if (result.unconfirmed) setNotice('团队已开启，但保存结果未确认，请稍后核对。')
      if (!instruction) openChat(result.rootId)
    } catch (e) {
      if (alive.current) {
        if (instruction) setDispatchError(`${describe(e)} 请先核对工作群，系统不会自动重发。`)
        else setError(describe(e))
      }
    } finally {
      busy.current = false
      if (alive.current) setStarting(false)
    }
  }

  const openMain = () => { if (root) openChat(root); else void start() }
  const openMember = (id: string) => {
    if (id === root) return openMain()
    const child = members.find(item => item.id === id)
    if (child) openChat(root, child)
  }
  const openDetail = (id: string, trigger?: HTMLElement | null) => {
    focusRef.current = trigger ?? document.activeElement as HTMLElement
    select(id); setDetail(true)
  }
  const closeDetail = () => { setDetail(false); focusRef.current?.focus() }
  const openPage = (pageId: string, roleId: string, source: 'detail' | 'node' = 'node') => {
    if (!openBusinessPage(pageId, { roleId, templateId: template.id, source })) setNotice(`「${PAGE_TABS[pageId] ?? '创作页'}」尚未接入当前空间`)
  }
  useEffect(() => {
    if (detail) closeRef.current?.focus()
    if (!detail && !panel) return
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (panel) { setPanel(false); panelTrigger.current?.focus() }
      else closeDetail()
    }
    const outside = (event: PointerEvent) => { if (!panelRef.current?.contains(event.target as Node)) setPanel(false) }
    window.addEventListener('keydown', escape)
    window.addEventListener('pointerdown', outside)
    return () => { window.removeEventListener('keydown', escape); window.removeEventListener('pointerdown', outside) }
  }, [detail, panel])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 6000)
    return () => clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    if (!moreOpen && !modeMenuOpen) return undefined
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (moreOpen && moreRef.current && !moreRef.current.contains(target)) setMoreOpen(false)
      if (modeMenuOpen && modeMenuRef.current && !modeMenuRef.current.contains(target)) setModeMenuOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMoreOpen(false)
        setModeMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [moreOpen, modeMenuOpen])

  async function submitPrompt() {
    if (busy.current) return
    const text = promptText.trim()
    if (modelsLoaded && !hasModel) {
      setNotice('尚未配置或选择可用模型，无法发送。请前往「设置 → 模型接入」配置后再试。')
      return
    }
    if (targetId && (!targetMember || error)) { setNotice('请确认成员仍在当前工作群。'); return }
    if (attachments.length || !text) {
      if (targetMember) openMember(targetMember.id)
      else if (root) openMain()
      else await start()
      if (attachments.length) setNotice('附件仅在本地预览，请在原生对话中添加并发送。未启动团队任务。')
      return
    }
    if (!targetMember) {
      if (occupied && !fresh) { setPanel(true); setNotice('选择架构开始新一轮，或点 + 指定成员续聊。'); return }
      return start(text)
    }
    busy.current = true; setStarting(true); setDispatchError('')
    try {
      await directMemberPrompt(targetMember.id, text, 'queue')
      if (alive.current) { setPromptText(''); openChat(root, targetMember) }
    } catch (e) {
      if (alive.current) setDispatchError(`${describe(e)} 请核对成员会话，未自动重发。`)
    } finally { busy.current = false; if (alive.current) setStarting(false) }
  }

  const composerExpanded = attachments.length > 0 || promptText.includes('\n') || promptText.length > 48

  const targetLabel = targetMember?.label || targetMember?.name || '成员'
  function choosePlan(id: TeamArchitecture) {
    setPlan(id); setPanel(false); setDetail(false); select('lead'); setTargetId('')
    setFresh(occupied || (!!root && projection?.agentPreset !== TEAM_LEAD_PRESET))
    promptRef.current?.focus()
  }

  const shared = { template, roles, members, tasks, boundMembers, onOpenMember: openMember, onOpenConversation: openMain }
  const islandTasks = useMemo(() => projection?.tasks.filter(t => t.status === 'in_progress') ?? [], [projection])
  const lists = { ...shared, boundSessionId: root, projectionEnabled: enabled, projectionError: error || null,
    projectionLoading: loading, onSelectRole: select, onOpenDetail: openDetail, onRefreshProjection: refresh }
  const workSnapshot = useMemo(() => ({ status: state, rootSessionId: root, templateId: template.id, error: error || undefined }), [state, root, template.id, error])
  const activity = useMemo(() => ({ runningSessionIds: !projection?.enabled ? [] : running.filter(id => id === root || projection.members.some(m => m.id === id)) }), [running, root, projection])
  const acceptTransfer = useCallback(({ seq }: {seq: number}) => setTransfer(current => current?.seq === seq ? undefined : current), [])

  return <section className="no996-wb no996-s3" data-no996-brand-root="" data-stage3-root="" data-stage3-mode={mode}
    data-stage3-bound-session={root} data-stage3-view={mode} aria-label="不加班 · 总控台">
    <div className="no996-s3__surface">
      <h1 className="no996-s3-srOnly">总控台</h1>
      <div className="no996-s3__topBar">
        <div className="no996-s3__archWrap" ref={panelRef}>
          <button className="no996-s3__archTrigger" ref={panelTrigger} aria-haspopup="dialog" aria-expanded={panel}
            data-stage3-team-state={state} onClick={() => setPanel(!panel)}>
            <span className="no996-s3__archTriggerText">{fresh ? '新一轮 · ' : ''}{TEAM_ARCHITECTURES[plan].name}</span>
            <ChevronDown size={14} strokeWidth={2} className="no996-s3__archTriggerChevron" aria-hidden="true" />
          </button>
          {panel && <div className="no996-s3__archPop" role="dialog" aria-label="工作群设置">
            <div className="no996-s3__archPopHead"><strong>{occupied ? '为新一轮选择架构' : '团队架构'}</strong><span>切换不中断任务</span></div>
            <div className="no996-s3__archList">
              {(Object.keys(TEAM_ARCHITECTURES) as TeamArchitecture[]).map(id => {
                const item = TEAM_ARCHITECTURES[id]
                const ArchIcon = ARCH_ICONS[id]
                const selectedArch = plan === id
                return <button key={id} type="button" className={`no996-s3__archItem${selectedArch ? ' is-selected' : ''}`}
                  aria-pressed={selectedArch} data-team-plan={id} disabled={starting} onClick={() => choosePlan(id)}>
                  <span className="no996-s3__archItemIcon" aria-hidden="true"><ArchIcon size={15} strokeWidth={1.9} /></span>
                  <span className="no996-s3__archItemBody">
                    <span className="no996-s3__archItemTitle">
                      <strong>{item.name}</strong>
                      <span className="no996-s3__archItemCount">{item.steps.length + 1} 角色</span>
                      {defaultPlan === id && <span className="no996-s3__archDefaultBadge">默认</span>}
                    </span>
                    <span className="no996-s3__archItemDesc">{item.description}</span>
                  </span>
                  <span className="no996-s3__archItemCheck" aria-hidden="true">
                    {selectedArch ? <Check size={15} strokeWidth={2.2} /> : null}
                  </span>
                </button>
              })}
            </div>
            <div className="no996-s3__archSep" role="separator" />
            <button className="no996-s3__archSetDefault" disabled={plan === defaultPlan} onClick={() => {
              try { localStorage.setItem(`${pin}:default`, plan); setDefaultPlan(plan) } catch { setNotice('浏览器未允许保存偏好。') }
            }}>{plan === defaultPlan ? '当前已是默认架构' : `设「${TEAM_ARCHITECTURES[plan].name}」为默认`}</button>
            <label className="no996-s3__sessionPick">主会话
              <select className="no996-s3__select" data-stage3-session-select="" value={root} disabled={starting} onChange={e => {
                const id = e.currentTarget.value
                try { remember(id); setPlan(readPlan(`${pin}:plan:${id}`) ?? defaultPlan) } catch (e) { setNotice(describe(e)) }
              }}>
                <option value="">新工作群（不删除原会话）</option>
                {root && !roots.some(s => s.id === root) && <option value={root}>当前工作群</option>}
                {roots.map((s, i) => <option key={s.id} value={s.id}>{s.displayTitle || s.title || `会话 ${i + 1}`}</option>)}
              </select>
            </label>
            <div className="no996-s3__archFoot">
              <button className="no996-s3__btn" onClick={openPlugins}>管理插件</button>
              <button className="no996-s3__btn" disabled={!root || loading} onClick={() => void refresh()}>刷新团队</button>
            </div>
          </div>}
        </div>
        <div className="no996-s3__hudBar no996-s3__hudBar--top">
          <nav className="no996-s3__views" role="tablist" aria-label="工作台视图">
            {modes.map(([id, label, Icon], index) => <button key={id} role="tab" id={`no996-s3-tab-${id}`} aria-controls="no996-s3-stage"
              data-stage3-mode-tab={id} className={`no996-s3__mode${id === mode ? ' is-active' : ''}`} aria-selected={id === mode} tabIndex={id === mode ? 0 : -1}
              onClick={() => { setMode(id); setDetail(false) }}
              onKeyDown={e => {
                const offset = ['ArrowRight','ArrowDown'].includes(e.key) ? 1 : ['ArrowLeft','ArrowUp'].includes(e.key) ? -1 : 0
                if (!offset && e.key !== 'Home' && e.key !== 'End') return
                e.preventDefault()
                const next = modes[e.key === 'Home' ? 0 : e.key === 'End' ? modes.length - 1 : (index + offset + modes.length) % modes.length][0]
                setMode(next); setDetail(false); document.getElementById(`no996-s3-tab-${next}`)?.focus()
              }}><Icon size={14} /><span>{label}</span></button>)}
          </nav>
          <span className="no996-s3__hudSep" aria-hidden="true" />
          <div className="no996-s3__moreWrap" ref={moreRef}>
            <button type="button" className="no996-s3__moreBtn" aria-label="更多操作" aria-haspopup="menu" aria-expanded={moreOpen}
              onClick={() => setMoreOpen(v => !v)}>
              <MoreHorizontal size={16} />
            </button>
            {moreOpen && <div className="no996-s3__hudMenu is-down" role="menu" aria-label="本页操作">
              <button type="button" role="menuitem" className="no996-s3__hudMenuItem"
                onClick={() => { setMoreOpen(false); setPanel(true) }}>切换主会话</button>
              <button type="button" role="menuitem" className="no996-s3__hudMenuItem" disabled={!root || loading}
                onClick={() => { setMoreOpen(false); void refresh() }}>刷新团队任务</button>
              <button type="button" role="menuitem" className="no996-s3__hudMenuItem"
                onClick={() => { setMoreOpen(false); openPlugins() }}>管理插件</button>
            </div>}
          </div>
        </div>
      </div>
      <div className="no996-s3__main">
        <div className={`no996-s3__stage no996-s3__stage--${mode}`} data-stage3-mode={mode} id="no996-s3-stage" role="tabpanel" aria-labelledby={`no996-s3-tab-${mode}`}>
          {!root && mode === 'group' ? <div className="no996-s3__welcome">
            <h2>今天想让团队完成什么？</h2>
            <p>{TEAM_ARCHITECTURES[plan].description}。输入指令后，分工和进度会显示在这里。</p>
            <button className="no996-s3__btn no996-s3__btn--primary" data-stage3-action="start-team" disabled={starting} onClick={() => void start()}>{starting ? '正在准备…' : '打开主管对话'}</button>
            <button className="no996-s3__link" disabled={starting} onClick={() => setPanel(true)}>继续已有会话</button>
          </div> : mode === 'group' ? <GroupWork {...lists} selectedRole={role ?? null} selectedMember={member} /> : null}
          {mode === 'team' && <TeamWork {...lists} selectedRoleId={role?.id} onOpenArchitectures={() => setPanel(true)} />}
          {mode === 'plane' && <BoardCanvas {...shared} {...(template === preview ? { boundMembers: {}, members: [], tasks: [] } : {})} runningSessionIds={activity.runningSessionIds} selectedRoleId={role?.id} loading={loading && !projection} useReducedMotion={reduced}
            onSelectRole={openDetail} onOpenTeam={id => { select(id); setMode('team') }} onOpenPage={openPage} />}
          {mode === 'island' && <div className="no996-s3__islandWrap" data-stage3-island-wrap="">
            <Stage3Island template={template} roles={roles} members={members} selectedRoleId={role?.id} isPreview={!root} adopted={!!root}
              onSelectRole={id => openDetail(id)} onOpenMember={openMember} transfer={transfer} onTransfer={acceptTransfer}
              spaceId={spaceId ?? null} rootSessionId={root} workSnapshot={workSnapshot} tasks={islandTasks} activity={activity}
              bindings={bindings} onRetryWork={refresh} />
          </div>}
        </div>
        {detail && role && <RoleDetail role={role} templateId={template.id} member={member} tasks={tasks} projectionEnabled={enabled}
          pageNotice={notice || null} closeButtonRef={closeRef} onClose={closeDetail} onOpenMember={openMember} onOpenConversation={openMain}
          onOpenPage={id => openPage(id, role.id, 'detail')} />}
      </div>
      <div className="no996-s3__toasts" aria-live="polite">
        {dispatchError && <div className="no996-s3__toast is-error" role="alert">{dispatchError}
          <button className="no996-s3__link" onClick={() => { setDispatchError(''); setMode('group'); void refresh() }}>核对任务</button></div>}
        {error && <div className="no996-s3__toast is-error" role="alert">{error}
          <button className="no996-s3__link" onClick={root ? refresh : openPlugins}>{root ? '重新读取' : '管理插件'}</button></div>}
        {notice && <div className="no996-s3__toast">{notice}</div>}
        {transfer && mode !== 'island' && <div className="no996-s3__toast">任务交接：{transfer.label}
          <button className="no996-s3__link" onClick={() => setMode('island')}>查看 3D 空间</button></div>}
        {projection && !enabled && !starting && <div className="no996-s3__toast">团队模式未开启
          {projection.agentPreset === TEAM_LEAD_PRESET ? <button className="no996-s3__link" onClick={() => void start()}>开启团队</button>
            : <button className="no996-s3__link" onClick={openMain}>前往原会话设置</button>}</div>}
      </div>
      {!chatDockOpen ? (
      <footer className="no996-s3__hud">
        <form
          className={`no996-s3__composer${composerExpanded ? ' is-expanded' : ''}${dragOver ? ' is-dragover' : ''}`}
          onSubmit={e => { e.preventDefault(); submitPrompt() }}
          onDragOver={e => { e.preventDefault(); if (!dragOver) setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={e => {
            e.preventDefault()
            setDragOver(false)
            if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files)
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            hidden
            onChange={e => { if (e.currentTarget.files) addFiles(e.currentTarget.files); e.currentTarget.value = '' }}
          />
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={e => { if (e.currentTarget.files) addFiles(e.currentTarget.files); e.currentTarget.value = '' }}
          />

          {attachments.length > 0 ? (
            <div className="no996-s3__composerAttachments" aria-label="已选附件">
              {attachments.map((item) =>
                item.isImage && item.previewUrl ? (
                  <div key={item.id} className="no996-s3__attachImg">
                    <img src={item.previewUrl} alt={item.name} />
                    <button type="button" className="no996-s3__attachRemove" aria-label={`移除 ${item.name}`} onClick={() => removeAttachment(item.id)}>
                      <X size={11} />
                    </button>
                  </div>
                ) : (
                  <div key={item.id} className="no996-s3__attachFile">
                    <FileText size={15} />
                    <span className="no996-s3__attachMeta">
                      <span className="no996-s3__attachName">{item.name}</span>
                      <span className="no996-s3__attachSize">{formatBytes(item.size)}</span>
                    </span>
                    <button type="button" className="no996-s3__attachRemove" aria-label={`移除 ${item.name}`} onClick={() => removeAttachment(item.id)}>
                      <X size={12} />
                    </button>
                  </div>
                ),
              )}
            </div>
          ) : null}

          <div className="no996-s3__composerRow">
            <div className="no996-s3__composerPlusWrap" ref={modeMenuRef}>
              <button type="button" className="no996-s3__composerPlus" aria-label="添加或打开方式" aria-haspopup="menu" aria-expanded={modeMenuOpen}
                onClick={() => setModeMenuOpen(v => !v)}>
                <Plus size={16} strokeWidth={1.9} />
              </button>
              {modeMenuOpen && <div className="no996-s3__hudMenu is-left" role="menu" aria-label="添加与打开方式">
                {members.filter(m => m.mode === 'continuable').map(m => <button key={m.id} type="button" role="menuitem" disabled={starting}
                  className="no996-s3__hudMenuItem" onClick={() => { setTargetId(m.id); setFresh(false); setModeMenuOpen(false); promptRef.current?.focus() }}>续聊 · {m.label || m.name || m.id}</button>)}
                <button type="button" role="menuitem" className="no996-s3__hudMenuItem"
                  onClick={() => { setModeMenuOpen(false); imageInputRef.current?.click() }}>
                  <ImageIcon size={14} style={{ marginRight: 7 }} />添加图片
                </button>
                <button type="button" role="menuitem" className="no996-s3__hudMenuItem"
                  onClick={() => { setModeMenuOpen(false); fileInputRef.current?.click() }}>
                  <Paperclip size={14} style={{ marginRight: 7 }} />添加文件
                </button>
                <div className="no996-s3__hudMenuSep" role="separator" />
                <button type="button" role="menuitemradio" aria-checked={openStyle === 'float'}
                  className={`no996-s3__hudMenuItem${openStyle === 'float' ? ' is-active' : ''}`}
                  onClick={() => { setOpenStyle('float'); setModeMenuOpen(false); promptRef.current?.focus() }}>
                  悬浮窗打开{openStyle === 'float' ? ' ✓' : ''}
                </button>
                <button type="button" role="menuitemradio" aria-checked={openStyle === 'dock'}
                  className={`no996-s3__hudMenuItem${openStyle === 'dock' ? ' is-active' : ''}`}
                  onClick={() => { setOpenStyle('dock'); setModeMenuOpen(false); promptRef.current?.focus() }}>
                  右侧栏打开{openStyle === 'dock' ? ' ✓' : ''}
                </button>
                <div className="no996-s3__hudMenuSep" role="separator" />
                <button type="button" role="menuitem" className="no996-s3__hudMenuItem"
                  onClick={() => { setModeMenuOpen(false); openMain() }}>进入完整对话</button>
              </div>}
            </div>

            {!targetId && plan === 'quick' && (!occupied || fresh) && <select className="no996-s3__quickKind" aria-label="快速创作能力" disabled={starting} value={quickKind}
              onChange={e => setQuickKind(e.target.value === 'image' ? 'image' : 'text')}><option value="text">文本</option><option value="image">图片</option></select>}
            {occupied && !targetId && <button type="button" disabled={starting} className="no996-s3__link" onClick={() => {
              if (fresh) { setFresh(false); setPlan(readPlan(`${pin}:plan:${root}`) ?? defaultPlan) } else choosePlan(plan)
            }}>{fresh ? '取消新一轮' : '新一轮'}</button>}
            {targetId ? (
              <span className="no996-s3__composerChip">
                <span>@{targetLabel}</span>
                <button type="button" aria-label="切回团队" onClick={() => setTargetId('')}>
                  <X size={11} />
                </button>
              </span>
            ) : null}

            <textarea
              ref={promptRef}
              rows={1}
              className="no996-s3__composerInput"
              value={promptText}
              readOnly={starting}
              placeholder={starting ? '正在准备团队…' : targetId ? `继续与${targetLabel}协作…` : occupied && !fresh ? '点 + 续聊成员，或开始新一轮…' : `输入任务，回车按「${TEAM_ARCHITECTURES[plan].name}」执行…`}
              aria-label="工作指令"
              onChange={e => setPromptText(e.currentTarget.value)}
              onPaste={e => {
                const items = Array.from(e.clipboardData?.files ?? [])
                if (items.length > 0) addFiles(items)
              }}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  submitPrompt()
                }
              }}
            />

            <select
              className={`no996-s3__modelPick${!hasModel && modelsLoaded ? ' is-empty' : ''}`}
              aria-label="选择模型"
              value={hasModel ? selectedModelKey : ''}
              onChange={(e) => {
                const next = e.currentTarget.value
                setSelectedModelKey(next)
                try { if (next) localStorage.setItem('no996.stage3.model.v1', next) } catch { /* ignore */ }
              }}
            >
              {availableModels.length === 0 ? (
                <option value="">{modelsLoaded ? '暂无可用模型' : '加载模型…'}</option>
              ) : (
                availableModels.map((m) => (
                  <option key={m.key} value={m.key}>{m.name}</option>
                ))
              )}
            </select>

            <button type="submit" className="no996-s3__composerSend" aria-label={!hasModel && modelsLoaded ? '请先选择模型' : attachments.length || !promptText.trim() ? '打开对话' : targetId ? '发送给成员' : occupied && !fresh ? '选择新一轮架构' : '应用并执行'} disabled={starting || (modelsLoaded && !hasModel)}
              data-stage3-action="open-conversation">
              <ArrowUp size={16} strokeWidth={2.2} />
            </button>
          </div>
        </form>
      </footer>
      ) : null}
    </div>
  </section>
}
