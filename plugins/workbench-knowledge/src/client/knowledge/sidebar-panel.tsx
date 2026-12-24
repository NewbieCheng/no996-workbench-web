import { useCallback, useEffect, useRef, useState } from 'react'
import { Banner, Button, Pressable, SearchField, Select, SkeletonRows } from '../../../../../shared/workbench-ui/client/ui'
import { describeWorkbenchError, errorCodeOf, isAbortError } from '../../../../../shared/workbench-ui/client/api'
import { deriveSideState, filterSidebarFiles, panelOffline, panelReadOnly, walkFiles, buildSideProjectOptions } from './model'
import { readSeen, requestKnowledgeIntent, seenStorageKey, writeSeen, type Tab } from './sidebar-runtime'
import { api, errorStatus } from './transport'
import { HIDDEN_POLL_MS, PANEL_KEY, POLL_MS } from './constants'
import { KnowledgeSidebarView } from './sidebar-view'

type SideProps = {
  sessionId?: string
  presentation?: string
  dismissOverlay?: () => void
  layout?: any
}

export function KnowledgeSidebar({ sessionId, presentation, dismissOverlay, layout }: SideProps) {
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
    <KnowledgeSidebarView
      presentation={presentation}
      sid={sid}
      meta={meta}
      readOnly={readOnly}
      offline={offline}
      ready={ready}
      failed={failed}
      bindingRes={bindingRes}
      bindingError={bindingError}
      files={files}
      filesLoading={filesLoading}
      pickerOpen={pickerOpen}
      pickerQuery={pickerQuery}
      setPickerQuery={setPickerQuery}
      filteredFiles={filteredFiles}
      pinned={pinned}
      pinnedSet={pinnedSet}
      boundProjectId={boundProjectId}
      boundProject={boundProject}
      draftsOfBound={draftsOfBound}
      currentRevision={currentRevision}
      seenRevision={seenRevision}
      showUpdate={showUpdate}
      writeDisabled={writeDisabled}
      sideState={sideState}
      sideProjectOptions={sideProjectOptions}
      opError={opError}
      notice={notice}
      onRetry={() => triggerRef.current()}
      openWithIntent={openWithIntent}
      openTab={openTab}
      markSeen={markSeen}
      mutateBinding={mutateBinding}
      togglePin={togglePin}
      togglePicker={togglePicker}
    />
  )
}
