/**
 * 1:1 reuse of the official DSH Session Panel (`aside[aria-label="会话面板"]`).
 *
 * Reads live data and REAL registered components directly from public host APIs:
 * - `conversation.session.panel.section` (e.g. `workbench-knowledge` Sidebar);
 * - `sessionPanelActivities` service (`observe(sessionId)`) for official
 *   background tasks and `workbench-memory` live status items;
 * - `conversation.session.panel.activity.item.content` / `.actions` for
 *   custom plugin item rendering (e.g. Memory auto-toggle & scope actions).
 *
 * Renders inside an isolated React ErrorBoundary per plugin section so no
 * third-party section expecting a private parent prop can ever break the panel.
 */
import {
  Component, useEffect, useMemo, useState, useSyncExternalStore,
  type ComponentType, type ReactNode,
} from 'react'
import { CheckCircle2, ChevronDown, ChevronRight, Folder, Loader2, MinusCircle, Square, XCircle } from 'lucide-react'
import {
  getSessionPanelHostRefs, subscribeSessionPanelHostRefs,
  type SlotEntryLite,
} from './sessionPanelBridge.ts'

class SectionErrorBoundary extends Component<{ readonly fallback: ReactNode; readonly children: ReactNode }, { readonly failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  override componentDidCatch() { /* degrade section gracefully */ }
  override render() { return this.state.failed ? this.props.fallback : this.props.children }
}

function resolveLabel(label: string | (() => string) | undefined, fallback: string): string {
  if (typeof label === 'string' && label.trim()) return label
  if (typeof label === 'function') {
    try {
      const value = label()
      if (typeof value === 'string' && value.trim()) return value
    } catch { /* ignore */ }
  }
  return fallback
}

function invokeInject(entry: SlotEntryLite | undefined, sessionId: string): Record<string, unknown> {
  if (!entry || typeof entry.inject !== 'function') return {}
  try {
    const res = (entry.inject as (id: string) => Record<string, unknown>)(sessionId)
    return res && typeof res === 'object' ? res : {}
  } catch {
    return {}
  }
}

interface ActivityEntrySnapshot {
  readonly id: string
  readonly title: string
  readonly order: number
  readonly uncounted: boolean
  readonly items: readonly {
    readonly id: string
    readonly status: string
    readonly text: string
    readonly icon?: string
    readonly time?: number | string | null
    readonly action?: { readonly kind: 'expand' } | { readonly kind: 'goto'; readonly onClick: () => void }
    readonly onStop?: () => Promise<unknown> | unknown
    readonly details?: {
      readonly title?: string | null
      readonly statusText?: string
      readonly description?: readonly string[]
    }
  }[]
}

function useLiveActivities(sessionId: string | undefined): readonly ActivityEntrySnapshot[] {
  const refs = useSyncExternalStore(
    subscribeSessionPanelHostRefs,
    getSessionPanelHostRefs,
    getSessionPanelHostRefs,
  )
  const [rows, setRows] = useState<readonly ActivityEntrySnapshot[]>([])

  useEffect(() => {
    const hub = refs?.getActivities()
    if (!hub || !sessionId) { setRows([]); return undefined }

    const releaseHold = hub.hold?.(sessionId)
    let itemUnsubs: Array<() => void> = []
    let disposed = false

    const readAll = () => {
      if (disposed) return
      const defs = [...hub.registeredActivities.getSnapshot()].sort(
        (a, b) => (a.order ?? 100) - (b.order ?? 100),
      )
      return defs
    }

    let currentObs = new Map<string, ReturnType<typeof hub.registeredActivities.getSnapshot>[number]['observe'] extends (id: string) => infer R ? R : never>()

    const emit = () => {
      if (disposed) return
      const defs = readAll() ?? []
      const next: ActivityEntrySnapshot[] = defs.map((def) => {
        const obs = currentObs.get(def.id)
        const items = obs ? obs.getSnapshot() : []
        let title = def.id
        try { title = def.title() || def.id } catch { /* ignore */ }
        return {
          id: def.id,
          title,
          order: def.order ?? 100,
          uncounted: def.uncounted === true,
          items,
        }
      })
      setRows(next)
    }

    const rebind = () => {
      for (const unsub of itemUnsubs) {
        try { unsub() } catch { /* ignore */ }
      }
      itemUnsubs = []
      currentObs = new Map()
      const defs = readAll() ?? []
      for (const def of defs) {
        try {
          const obs = def.observe(sessionId)
          currentObs.set(def.id, obs as any)
          itemUnsubs.push(obs.subscribe(emit))
        } catch { /* ignore */ }
      }
      emit()
    }

    rebind()
    const unsubReg = hub.registeredActivities.subscribe(rebind)

    return () => {
      disposed = true
      try { unsubReg() } catch { /* ignore */ }
      for (const unsub of itemUnsubs) {
        try { unsub() } catch { /* ignore */ }
      }
      try { releaseHold?.() } catch { /* ignore */ }
    }
  }, [refs, sessionId])

  return rows
}

function StatusGlyph({ status }: { readonly status: string }) {
  if (status === 'running' || status === 'pending' || status === 'active') {
    return <Loader2 size={13} strokeWidth={2} className="no996-sp__spin" aria-hidden="true" />
  }
  if (status === 'completed' || status === 'done' || status === 'success' || status === 'ok') {
    return <CheckCircle2 size={13} strokeWidth={2} style={{ color: '#16a34a' }} aria-hidden="true" />
  }
  if (status === 'failed' || status === 'error') {
    return <XCircle size={13} strokeWidth={2} style={{ color: '#dc2626' }} aria-hidden="true" />
  }
  return <MinusCircle size={13} strokeWidth={1.8} style={{ color: 'var(--dsw-alias-label-tertiary, #81858c)' }} aria-hidden="true" />
}

export interface OfficialSessionPanelBridgeProps {
  readonly sessionId: string
  readonly cwd?: string
  readonly presetLabel: string
  readonly presetId?: string
  readonly onOpenFullConversation?: () => void
}

export function OfficialSessionPanelBridge({
  sessionId,
  cwd,
  presetLabel,
  presetId,
}: OfficialSessionPanelBridgeProps) {
  const refs = useSyncExternalStore(
    subscribeSessionPanelHostRefs,
    getSessionPanelHostRefs,
    getSessionPanelHostRefs,
  )
  const activities = useLiveActivities(sessionId)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({})

  const sectionEntries = useMemo(() => {
    const slots = refs?.getSlots()
    if (!slots) return []
    try {
      // Skip the built-in environment section (rendered cleanly at top) and
      // mount every real plugin section (e.g. `no996.knowledge.summary`).
      return [...slots.entriesOfSlot('conversation.session.panel.section')]
        .filter((e) => e.options?.id !== 'environment')
        .sort((a, b) => (a.options?.order ?? 100) - (b.options?.order ?? 100))
    } catch {
      return []
    }
  }, [refs])

  const contentEntryByKey = useMemo(() => {
    const slots = refs?.getSlots()
    const map = new Map<string, SlotEntryLite>()
    if (!slots) return map
    try {
      for (const e of slots.entriesOfSlot('conversation.session.panel.activity.item.content')) {
        if (e.options?.key) map.set(e.options.key, e)
      }
    } catch { /* ignore */ }
    return map
  }, [refs])

  const actionsEntryByKey = useMemo(() => {
    const slots = refs?.getSlots()
    const map = new Map<string, SlotEntryLite>()
    if (!slots) return map
    try {
      for (const e of slots.entriesOfSlot('conversation.session.panel.activity.item.actions')) {
        if (e.options?.key) map.set(e.options.key, e)
      }
    } catch { /* ignore */ }
    return map
  }, [refs])

  const folderName = cwd
    ? cwd.split(/[\\/]/).filter(Boolean).pop() || cwd
    : 'default-workspace'

  const toggleSection = (id: string) =>
    setCollapsedSections((prev) => ({ ...prev, [id]: !prev[id] }))

  return (
    <aside
      className="no996-sp"
      role="complementary"
      aria-label="会话面板"
      data-session-panel="overlay"
    >
      <div className="no996-sp__scroll">
        {/* 1. 环境 */}
        <section className="no996-sp__section" aria-label="环境">
          <div className="no996-sp__sectionHead">
            <span className="no996-sp__sectionTitle">环境</span>
          </div>
          <div className="no996-sp__envRow" title={cwd || sessionId}>
            <Folder size={14} strokeWidth={1.75} aria-hidden="true" />
            <span className="no996-sp__envName">{folderName}</span>
            {cwd ? <span className="no996-sp__envPath">{cwd}</span> : null}
          </div>
          {presetId ? (
            <div className="no996-sp__envMeta">
              预设：{presetLabel}
            </div>
          ) : null}
        </section>

        {/* 2. 真实已注册 Plugin Sections（如 workbench-knowledge 知识库 Sidebar） */}
        {sectionEntries.map((entry, idx) => {
          const id = entry.options?.id ?? `section-${idx}`
          const title = resolveLabel(entry.options?.label, id)
          const SectionComp = entry.component as ComponentType<Record<string, unknown>>
          const injected = invokeInject(entry, sessionId)
          const collapsed = Boolean(collapsedSections[id])
          return (
            <section key={id} className="no996-sp__section" data-session-panel-section={id}>
              <button
                type="button"
                className="no996-sp__sectionHeadBtn"
                onClick={() => toggleSection(id)}
                aria-expanded={!collapsed}
              >
                <span className="no996-sp__sectionTitle">{title}</span>
                {collapsed ? <ChevronRight size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
              </button>
              {!collapsed && SectionComp ? (
                <div className="no996-sp__sectionBody">
                  <SectionErrorBoundary fallback={<div className="no996-sp__empty">暂无法在此预览「{title}」区块</div>}>
                    <SectionComp
                      {...injected}
                      sessionId={sessionId}
                      collapsed={false}
                    />
                  </SectionErrorBoundary>
                </div>
              ) : null}
            </section>
          )
        })}

        {/* 3. 真实 sessionPanelActivities（记忆 4 项、官方后台任务等） */}
        {activities.map((group) => {
          const collapsed = Boolean(collapsedSections[`act:${group.id}`])
          const count = group.uncounted ? undefined : group.items.length
          if (group.items.length === 0 && group.id !== 'memory') return null
          return (
            <section
              key={`act:${group.id}`}
              className="no996-sp__section"
              data-session-panel-activity={group.id}
            >
              <button
                type="button"
                className="no996-sp__sectionHeadBtn"
                onClick={() => toggleSection(`act:${group.id}`)}
                aria-expanded={!collapsed}
              >
                <span className="no996-sp__sectionTitleWrap">
                  <span className="no996-sp__sectionTitle">{group.title}</span>
                  {typeof count === 'number' && count > 0 ? (
                    <span className="no996-sp__badge">{count}</span>
                  ) : null}
                </span>
                {collapsed ? <ChevronRight size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
              </button>
              {!collapsed ? (
                <div className="no996-sp__actList">
                  {group.items.length === 0 ? (
                    <div className="no996-sp__empty">暂无记录</div>
                  ) : group.items.map((item) => {
                    const rowKey = `${group.id}:${item.id}`
                    const isOpen = Boolean(expanded[rowKey])
                    const contentEntry = item.icon ? contentEntryByKey.get(item.icon) : undefined
                    const actionsEntry = item.icon ? actionsEntryByKey.get(item.icon) : undefined
                    const ContentComp = contentEntry?.component as ComponentType<Record<string, unknown>> | undefined
                    const ActionsComp = actionsEntry?.component as ComponentType<Record<string, unknown>> | undefined
                    return (
                      <div key={rowKey} className="no996-sp__actItem">
                        <div className="no996-sp__actRow">
                          <span className="no996-sp__actGlyph">
                            <StatusGlyph status={item.status} />
                          </span>
                          <button
                            type="button"
                            className="no996-sp__actTextBtn"
                            onClick={() => {
                              if (item.action?.kind === 'goto') item.action.onClick()
                              else setExpanded((prev) => ({ ...prev, [rowKey]: !prev[rowKey] }))
                            }}
                            title={item.text}
                          >
                            {item.text}
                          </button>
                          {ActionsComp ? (
                            <span className="no996-sp__actActions">
                              <SectionErrorBoundary fallback={null}>
                                <ActionsComp
                                  {...invokeInject(actionsEntry, sessionId)}
                                  sessionId={sessionId}
                                  item={item}
                                />
                              </SectionErrorBoundary>
                            </span>
                          ) : null}
                          {item.onStop && (item.status === 'running' || item.status === 'pending') ? (
                            <button
                              type="button"
                              className="no996-sp__stopBtn"
                              aria-label="停止"
                              title="停止"
                              onClick={() => { void item.onStop?.() }}
                            >
                              <Square size={10} fill="currentColor" aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>
                        {isOpen && (ContentComp || item.details?.description?.length) ? (
                          <div className="no996-sp__actDetail">
                            {ContentComp ? (
                              <SectionErrorBoundary fallback={null}>
                                <ContentComp
                                  {...invokeInject(contentEntry, sessionId)}
                                  sessionId={sessionId}
                                  item={item}
                                />
                              </SectionErrorBoundary>
                            ) : (
                              item.details?.description?.map((line, i) => (
                                <p key={i} className="no996-sp__actDesc">{line}</p>
                              ))
                            )}
                          </div>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              ) : null}
            </section>
          )
        })}
      </div>
    </aside>
  )
}
