/**
 * 1:1 official-styled Session header bar shared by `NativeChatDock` and
 * `GroupWork`:
 * - Left: underlined official view tabs (`对话 | 轨迹`), matching DSH's
 *   `ConversationRoot.module.css` (blue active indicator, 13px, gap 24px);
 * - Right: official 28x28 icon-only buttons — List icon toggling the real
 *   `OfficialSessionPanelBridge` (`aside[aria-label="会话面板"]` with 环境,
 *   知识库, 记忆, 后台任务) + `...` context menu.
 */
import { useEffect, useRef, useState } from 'react'
import { Copy, ExternalLink, List, MoreHorizontal, RefreshCw } from 'lucide-react'
import { TEAM_PRESETS, TEAM_VIDEO_PRESET } from '../../../../../shared/team-presets.ts'
import { OfficialSessionPanelBridge } from './OfficialSessionPanelBridge.tsx'

export type EmbeddedConversationView = 'chat' | 'trajectory'

export interface SessionMetaSnapshot {
  readonly sessionId: string
  readonly agentPreset?: string
  readonly cwd?: string
  readonly tasks: readonly {
    readonly id: string
    readonly subject: string
    readonly status: string
    readonly ownerName?: string
  }[]
  readonly subagentCount: number
}

const PRESET_LABELS = new Map<string, string>([
  ...TEAM_PRESETS.map((p) => [p.id, p.name] as const),
  [TEAM_VIDEO_PRESET, '视频剪辑'],
])

export function formatPresetLabel(presetId?: string): string {
  if (!presetId) return '默认模式'
  return PRESET_LABELS.get(presetId) ?? presetId
}

async function fetchSessionMeta(sessionId: string, signal: AbortSignal): Promise<SessionMetaSnapshot | null> {
  if (!sessionId || typeof fetch !== 'function') return null
  const rpcId = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `meta-${Date.now()}-${Math.random().toString(16).slice(2)}`
  const res = await fetch('/api/session/projections', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({
      type: 'client-request',
      rpcId,
      method: 'session/projections',
      payload: { args: { request: { sessionId } } },
    }),
    signal,
  })
  if (!res.ok) return null
  const body = await res.json().catch(() => null)
  if (body?.result?.ok !== true) return null
  const raw = body.result.value
  const values = raw?.values && typeof raw.values === 'object' ? raw.values : raw
  if (!values || typeof values !== 'object') return null
  const agentPreset = typeof values.agentPreset === 'string' && values.agentPreset.trim()
    ? values.agentPreset.trim()
    : undefined
  const cwd = typeof values.workingDirectory === 'string' && values.workingDirectory.trim()
    ? values.workingDirectory.trim()
    : typeof values.cwd === 'string' && values.cwd.trim()
      ? values.cwd.trim()
      : undefined
  const rawTasks = Array.isArray(values?.agentTeam?.tasks) ? values.agentTeam.tasks : []
  const tasks = rawTasks
    .filter((t: any) => t && typeof t.id === 'string' && t.status !== 'deleted')
    .slice(0, 12)
    .map((t: any) => ({
      id: t.id as string,
      subject: typeof t.subject === 'string' && t.subject.trim() ? t.subject.trim() : t.id,
      status: typeof t.status === 'string' ? t.status : 'unknown',
      ...(typeof t.ownerName === 'string' && t.ownerName.trim() ? { ownerName: t.ownerName.trim() } : {}),
    }))
  const catalog = values?.subagentCatalog
  const members = Array.isArray(catalog) ? catalog : Array.isArray(catalog?.members) ? catalog.members : []
  return {
    sessionId,
    ...(agentPreset ? { agentPreset } : {}),
    ...(cwd ? { cwd } : {}),
    tasks,
    subagentCount: members.length,
  }
}

export interface SessionMetaBarProps {
  readonly sessionId?: string
  readonly knownPresetId?: string
  readonly knownTasks?: readonly {
    readonly id: string
    readonly subject?: string
    readonly status?: string
    readonly ownerName?: string | null
  }[]
  readonly view: EmbeddedConversationView
  readonly onViewChange: (view: EmbeddedConversationView) => void
  readonly onOpenFullConversation?: () => void
  readonly compact?: boolean
}

export function SessionMetaBar({
  sessionId,
  knownPresetId,
  view,
  onViewChange,
  onOpenFullConversation,
  compact = false,
}: SessionMetaBarProps) {
  const [panelOpen, setPanelOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [meta, setMeta] = useState<SessionMetaSnapshot | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)
  const wrapRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!sessionId) { setMeta(null); return undefined }
    const ctrl = new AbortController()
    let active = true
    const load = () => {
      void fetchSessionMeta(sessionId, ctrl.signal)
        .then((next) => { if (active && next) setMeta(next) })
        .catch(() => { /* best-effort read-only metadata */ })
    }
    load()
    return () => { active = false; ctrl.abort() }
  }, [sessionId, panelOpen, refreshTick])

  useEffect(() => {
    if (!panelOpen && !moreOpen) return undefined
    const onDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setPanelOpen(false)
        setMoreOpen(false)
      }
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPanelOpen(false)
        setMoreOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [panelOpen, moreOpen])

  const presetId = meta?.agentPreset ?? knownPresetId
  const presetLabel = formatPresetLabel(presetId)

  const copySessionId = () => {
    if (!sessionId) return
    try { void navigator.clipboard?.writeText(sessionId) } catch { /* ignore */ }
    setMoreOpen(false)
  }

  return (
    <div
      className={`no996-officialHdr${compact ? ' is-compact' : ''}`}
      data-no996-session-metabar=""
      role="toolbar"
      aria-label="会话视图与状态"
    >
      <div className="no996-officialHdr__tabs" role="tablist" aria-label="对话轨迹">
        <button
          type="button"
          role="tab"
          aria-selected={view === 'chat'}
          data-no996-view-tab="chat"
          className={`no996-officialHdr__tab${view === 'chat' ? ' is-active' : ''}`}
          onClick={() => onViewChange('chat')}
        >
          对话
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === 'trajectory'}
          data-no996-view-tab="trajectory"
          className={`no996-officialHdr__tab${view === 'trajectory' ? ' is-active' : ''}`}
          onClick={() => onViewChange('trajectory')}
        >
          轨迹
        </button>
      </div>

      <div className="no996-officialHdr__utils" ref={wrapRef} aria-label="会话面板">
        <button
          type="button"
          className={`no996-officialHdr__iconBtn${panelOpen ? ' is-active' : ''}`}
          data-no996-env-tasks-toggle=""
          aria-expanded={panelOpen}
          aria-haspopup="dialog"
          aria-label="会话面板"
          title="会话面板（环境、知识库、记忆、后台任务）"
          onClick={() => { setMoreOpen(false); setPanelOpen((v) => !v) }}
        >
          <List size={16} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`no996-officialHdr__iconBtn${moreOpen ? ' is-active' : ''}`}
          aria-expanded={moreOpen}
          aria-haspopup="menu"
          aria-label="更多操作"
          title="更多操作"
          onClick={() => { setPanelOpen(false); setMoreOpen((v) => !v) }}
        >
          <MoreHorizontal size={16} strokeWidth={1.75} aria-hidden="true" />
        </button>

        {panelOpen && sessionId ? (
          <div className="no996-officialHdr__panelSeat">
            <OfficialSessionPanelBridge
              sessionId={sessionId}
              cwd={meta?.cwd}
              presetLabel={presetLabel}
              presetId={presetId}
              onOpenFullConversation={onOpenFullConversation}
            />
          </div>
        ) : null}

        {moreOpen ? (
          <div className="no996-officialHdr__menu" role="menu" aria-label="会话操作">
            {onOpenFullConversation ? (
              <button
                type="button"
                role="menuitem"
                className="no996-officialHdr__menuItem"
                onClick={() => { setMoreOpen(false); onOpenFullConversation() }}
              >
                <ExternalLink size={13} aria-hidden="true" />
                <span>在主对话中打开</span>
              </button>
            ) : null}
            <button
              type="button"
              role="menuitem"
              className="no996-officialHdr__menuItem"
              onClick={() => { setRefreshTick((n) => n + 1); setMoreOpen(false) }}
            >
              <RefreshCw size={13} aria-hidden="true" />
              <span>刷新会话状态</span>
            </button>
            {sessionId ? (
              <button
                type="button"
                role="menuitem"
                className="no996-officialHdr__menuItem"
                onClick={copySessionId}
              >
                <Copy size={13} aria-hidden="true" />
                <span>复制会话 ID</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
