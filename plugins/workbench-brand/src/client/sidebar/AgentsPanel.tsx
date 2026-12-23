import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import {
  getStage3State,
  getTeamProjection,
  getTemplates,
  readRootSessions,
  type SessionSummaryLite,
} from '../stage3/api.ts'
import {
  describeDataError,
  isAbortError,
  normalizeStage3State,
  normalizeTemplates,
  sessionOptionLabel,
  totalRoleCount,
  type TemplateBrief,
} from './model.ts'
import { AdoptedTemplateCard, CapabilityPresetsCard, TeamProjectionSnapshot } from './panels/AgentsCards.tsx'
import { ACTIVE_CAPABILITY_PRESETS } from './panels/agents-config.ts'
import { agentsStatusText, type AdoptedView, type ProjectionView } from './panels/agents-model.ts'

export interface AgentsPanelProps {
  openWorkbench: () => void
  openConversation: () => void
  sessions?: any
  uiWorkspace?: { openSession?: (sessionId: string) => void } | null
}

/**
 * Additive, read-only "智能体" panel. Reuses the stage-3 same-origin APIs and
 * official Agent Teams projections; never creates a team, member, task, or
 * second chat/execution chain.
 */
export function AgentsPanel({ openWorkbench, openConversation, sessions, uiWorkspace }: AgentsPanelProps) {
  const selectId = useId()
  const [templates, setTemplates] = useState<TemplateBrief[]>([])
  const [adopted, setAdopted] = useState<AdoptedView | null>(null)
  const [bootLoading, setBootLoading] = useState(true)
  const [bootError, setBootError] = useState<string | null>(null)
  const [bootKey, setBootKey] = useState(0)
  const [sessionsList, setSessionsList] = useState<SessionSummaryLite[]>([])
  const [sessionId, setSessionId] = useState('')
  const [projection, setProjection] = useState<ProjectionView | null>(null)
  const [projectionLoading, setProjectionLoading] = useState(false)
  const [projectionError, setProjectionError] = useState<string | null>(null)
  const [projectionKey, setProjectionKey] = useState(0)
  const [memberNavError, setMemberNavError] = useState<string | null>(null)

  // Templates and persisted adoption state for the current space (same routes as the homepage).
  useEffect(() => {
    const controller = new AbortController()
    let alive = true
    setBootLoading(true)
    setBootError(null)
    void Promise.all([getTemplates(controller.signal), getStage3State(controller.signal)])
      .then(([listed, current]) => {
        if (!alive) return
        const nextTemplates = normalizeTemplates(listed).templates
        const nextState = normalizeStage3State(current)
        setTemplates(nextTemplates)
        setAdopted({
          adoptedTemplateId: nextState.adoptedTemplateId,
          updatedAt: nextState.updatedAt,
          presetIds: nextState.presetIds,
        })
      })
      .catch((error) => {
        if (!alive || controller.signal.aborted || isAbortError(error)) return
        setAdopted(null)
        setBootError(describeDataError(error, '读取当前空间的组织模板与采用状态失败'))
      })
      .finally(() => {
        if (alive) setBootLoading(false)
      })
    return () => {
      alive = false
      controller.abort()
    }
  }, [bootKey])

  const refreshSessions = useCallback(() => {
    const next = readRootSessions(sessions)
    setSessionsList(next)
    setSessionId((current) => (current && next.some((row) => row.id === current) ? current : (next[0]?.id ?? '')))
  }, [sessions])

  useEffect(() => {
    refreshSessions()
    if (!sessions?.list?.subscribe) return undefined
    let unsubscribe: (() => void) | undefined
    try {
      unsubscribe = sessions.list.subscribe(() => refreshSessions())
    } catch {
      unsubscribe = undefined
    }
    return () => {
      try { unsubscribe?.() } catch { /* ignore */ }
    }
  }, [sessions, refreshSessions])

  // Read the official root-session projection for the selected native conversation.
  useEffect(() => {
    if (!sessionId) {
      setProjection(null)
      setProjectionError(null)
      setProjectionLoading(false)
      return undefined
    }
    const controller = new AbortController()
    let alive = true
    setProjection(null)
    setProjectionError(null)
    setProjectionLoading(true)
    void getTeamProjection(sessionId, controller.signal)
      .then((next) => {
        if (!alive) return
        setProjection({ enabled: next.enabled, tasks: next.tasks, members: next.members })
      })
      .catch((error) => {
        if (!alive || controller.signal.aborted || isAbortError(error)) return
        setProjection(null)
        setProjectionError(describeDataError(error, '读取官方 Agent Teams 投影失败'))
      })
      .finally(() => {
        if (alive) setProjectionLoading(false)
      })
    return () => {
      alive = false
      controller.abort()
    }
  }, [sessionId, projectionKey])

  const refreshAll = () => {
    refreshSessions()
    setMemberNavError(null)
    setBootKey((value) => value + 1)
    setProjectionKey((value) => value + 1)
  }

  const adoptedTemplate = useMemo(
    () => (adopted?.adoptedTemplateId ? templates.find((template) => template.id === adopted.adoptedTemplateId) ?? null : null),
    [templates, adopted?.adoptedTemplateId],
  )
  const roleTotal = useMemo(() => totalRoleCount(templates), [templates])
  const stateAttr = bootError ? 'error' : bootLoading ? 'loading' : 'ready'

  const openMember = (memberId: string) => {
    setMemberNavError(null)
    try {
      if (typeof uiWorkspace?.openSession === 'function') {
        uiWorkspace.openSession(memberId)
        return
      }
    } catch (error) {
      console.warn('[no996-workbench-brand] 无法直接打开成员会话，转到原生对话', error)
    }
    openConversation()
  }

  const statusText = agentsStatusText({ bootLoading, bootError, adoptedTemplate, templates, roleTotal })

  return (
    <section
      className="no996-side-page"
      data-no996-sidebar-panel="agents"
      data-no996-side-state={stateAttr}
      aria-label="不加班 · 智能体概览"
      aria-labelledby="no996-side-agents-title"
    >
      <div className="no996-side-inner">
        <header className="no996-side-head">
          <div className="no996-side-headText">
            <span className="no996-side-eyebrow">不加班 AI 工作台 · 只读概览</span>
            <h1 id="no996-side-agents-title" className="no996-side-title">智能体</h1>
            <p className="no996-side-lead">
              查看当前空间已采用的组织模板岗位预设，并只读观察最近原生根会话的官方 Agent Teams 投影。
              这里不创建成员、不派发任务、不模拟进度；执行、成员子会话与工具审批都在官方 DSH 原生界面中完成。
            </p>
          </div>
          <div className="no996-side-actions">
            <button type="button" className="no996-side-btn" onClick={refreshAll} disabled={bootLoading} data-no996-side-refresh="agents">
              {bootLoading ? '读取中…' : '刷新只读状态'}
            </button>
            <button type="button" className="no996-side-btn" onClick={openWorkbench} data-no996-side-action="open-workbench">
              回到首页
            </button>
            <button type="button" className="no996-side-btn no996-side-btn--primary" onClick={openConversation} data-no996-side-action="open-conversation">
              进入原生对话
            </button>
          </div>
        </header>

        <p className="no996-side-statusLine" role="status" data-no996-side-status="agents">{statusText}</p>

        {bootError ? (
          <div className="no996-side-alert" role="alert" data-no996-side-error="agents">
            <span>{bootError}</span>
            <span className="no996-side-alertHint">阶段三业务路由可能尚未接线，或业务插件已在本空间停用；本页不会用示例模板代替真实数据。</span>
            <button type="button" className="no996-side-btn no996-side-btn--small" onClick={() => setBootKey((value) => value + 1)} data-no996-side-retry="agents">
              重试
            </button>
          </div>
        ) : null}

        <div className="no996-side-grid no996-side-grid--two">
          <AdoptedTemplateCard
            bootLoading={bootLoading}
            bootError={bootError}
            adopted={adopted}
            adoptedTemplate={adoptedTemplate}
            onOpenWorkbench={openWorkbench}
          />
          <CapabilityPresetsCard presets={ACTIVE_CAPABILITY_PRESETS} />
        </div>

        <section className="no996-side-card" aria-labelledby="no996-side-team-title" data-no996-side-team-section="">
          <div className="no996-side-cardHead">
            <h2 id="no996-side-team-title" className="no996-side-cardTitle">官方 Agent Teams · 只读观察</h2>
            <button
              type="button"
              className="no996-side-btn no996-side-btn--small"
              onClick={() => setProjectionKey((value) => value + 1)}
              disabled={projectionLoading || !sessionId}
              data-no996-side-refresh="team-projection"
            >
              {projectionLoading ? '读取中…' : '刷新投影'}
            </button>
          </div>
          <p className="no996-side-cardText">
            数据来自官方 <code className="no996-side-code">session/projections</code> 的只读快照；成员的岗位预设只按官方 <code className="no996-side-code">agentPreset</code> 精确匹配，不按名字猜测。
          </p>

          {sessionsList.length === 0 ? (
            <div className="no996-side-empty" data-no996-side-team="unbound">
              <strong>还没有可观察的原生主会话</strong>
              <p>打开原生对话并开始会话后，这里才会读取该空间最近根会话的官方 Agent Teams 投影。本页不会预填成员、任务或进度。</p>
              <button type="button" className="no996-side-btn no996-side-btn--small" onClick={openConversation} data-no996-side-action="team-open-conversation">
                进入原生对话
              </button>
            </div>
          ) : (
            <>
              <div className="no996-side-field">
                <label className="no996-side-label" htmlFor={selectId}>观察的原生根会话</label>
                <select
                  id={selectId}
                  className="no996-side-select"
                  data-no996-side-session-select=""
                  value={sessionId}
                  onChange={(event) => { setMemberNavError(null); setSessionId(event.target.value) }}
                >
                  {sessionsList.map((row) => (
                    <option key={row.id} value={row.id}>{sessionOptionLabel(row)}</option>
                  ))}
                </select>
              </div>

              {projectionError ? (
                <div className="no996-side-alert" role="alert" data-no996-side-error="team-projection">
                  <span>{projectionError}</span>
                  <span className="no996-side-alertHint">官方投影当前不可用；本页不会显示占位成员或示例任务。</span>
                  <button type="button" className="no996-side-btn no996-side-btn--small" onClick={() => setProjectionKey((value) => value + 1)} data-no996-side-retry="team-projection">
                    重试
                  </button>
                </div>
              ) : projectionLoading && projection === null ? (
                <p className="no996-side-muted" role="status" data-no996-side-team="loading">正在读取官方团队投影…</p>
              ) : projection === null ? (
                <p className="no996-side-muted" role="status" data-no996-side-team="loading">等待读取官方团队投影…</p>
              ) : projection.enabled ? (
                <TeamProjectionSnapshot
                  projection={projection}
                  templates={templates}
                  memberNavError={memberNavError}
                  onOpenMember={openMember}
                />
              ) : (
                <div className="no996-side-empty" data-no996-side-team="disabled">
                  <strong>该原生主会话当前没有启用官方 Agent Teams 团队投影</strong>
                  <p>官方返回 <code className="no996-side-code">agentTeam.enabled = false</code>（或未提供团队投影）。本页不会据此虚构成员或任务；请在官方原生对话中查看或启用团队能力。</p>
                </div>
              )}
            </>
          )}
        </section>

        <p className="no996-side-foot">
          本页只读：不创建团队、不派发消息、不启动任务、不改模型或权限。停用 <code className="no996-side-code">@no996/workbench-brand</code> 后，本入口、面板与样式会一并释放。
        </p>
      </div>
    </section>
  )
}
