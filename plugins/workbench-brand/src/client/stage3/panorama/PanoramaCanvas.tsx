import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { acquireSharedStyle } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import type { DepartmentSkillDef } from '../../../../../../shared/department-skills.ts'
import type { OrchestrationSnapshot } from '../orchestration/types.ts'
import { PanoramaKpiGrid, type KpiDisplayState } from './PanoramaKpiGrid.tsx'
import { PanoramaIntelligenceStrip, type IntelDisplayState } from './PanoramaIntelligenceStrip.tsx'
import { PanoramaActivityRail } from './PanoramaActivityRail.tsx'
import { PanoramaBoard } from './panels/PanoramaBoard.tsx'
import { PanoramaDeptSkillsDialog } from './panels/PanoramaDeptSkillsDialog.tsx'
import { PanoramaMiniBar } from './panels/PanoramaMiniBar.tsx'
import { PanoramaReportDialog } from './panels/PanoramaReportDialog.tsx'
import type { TaskCenterOpenRequest } from '../taskCenter/bridge.ts'
import {
  anchorOf,
  buildEdgeGeoms,
  groupAgentsByDept,
  logsFromSnapshot,
  readStored,
  shouldShowMiniToolbar,
  type EdgeGeom,
} from './panels/model.ts'
import panoramaCss from './panorama.css'
import panoramaSharedCss from './panorama.shared-controls.css'

export interface PanoramaCanvasProps {
  readonly snapshot: OrchestrationSnapshot
  readonly selectedRoleId?: string
  readonly storageKey?: string
  readonly telemetryLoading?: boolean
  readonly useReducedMotion?: boolean
  readonly onSelectRole: (roleId: string, trigger?: HTMLElement | null) => void
  readonly onDecideReview?: (reviewId: string, decision: 'approved' | 'rejected') => void
  readonly onOpenPanel?: (panelId: string) => void
  readonly onOpenTaskCenter?: (request?: TaskCenterOpenRequest) => void
  /** Developer diagnostics (logs). Off for ordinary users. */
  readonly showLogs?: boolean
  readonly onOpenTeam?: () => void
  readonly onOpenCanvas?: () => void
  readonly onOpenTaskBoard?: () => void
}

export function PanoramaCanvas({
  snapshot,
  selectedRoleId,
  storageKey = 'no996:pano',
  telemetryLoading = false,
  useReducedMotion = false,
  onSelectRole,
  onDecideReview,
  onOpenPanel,
  onOpenTaskCenter,
  showLogs = false,
  onOpenTeam,
  onOpenCanvas,
  onOpenTaskBoard,
}: PanoramaCanvasProps) {
  const boardRef = useRef<HTMLDivElement | null>(null)
  const ownerRef = useRef<HTMLDivElement | null>(null)
  const advisorRef = useRef<HTMLDivElement | null>(null)
  const dispatcherRef = useRef<HTMLDivElement | null>(null)
  const reviewSectionRef = useRef<HTMLDivElement>(null)
  const deptRefs = useRef<Map<string, HTMLDivElement>>(new Map())

  const [kpiMode, setKpiMode] = useState<KpiDisplayState>(() =>
    readStored(`${storageKey}:kpi`, ['expanded', 'dots', 'hidden'] as const, 'expanded'),
  )
  // Default Memory & Knowledge strip to ultra-clean compact dots so entire cockpit fits 1440x900
  const [intelMode, setIntelMode] = useState<IntelDisplayState>(() =>
    readStored(`${storageKey}:intel`, ['expanded', 'dots', 'hidden'] as const, 'dots'),
  )
  const [railOpen, setRailOpen] = useState<boolean>(() =>
    readStored(`${storageKey}:rail`, ['open', 'closed'] as const, 'open') === 'open',
  )
  const [collapsedDepts, setCollapsedDepts] = useState<string[]>([])
  const [focusedRoleId, setFocusedRoleId] = useState<string>(selectedRoleId ?? '')
  const [reportOpen, setReportOpen] = useState(false)
  const [activeDeptSkills, setActiveDeptSkills] = useState<DepartmentSkillDef | null>(null)
  const [geoms, setGeoms] = useState<EdgeGeom[]>([])
  const [svgSize, setSvgSize] = useState({ w: 800, h: 420 })

  useEffect(() => {
    if (selectedRoleId) setFocusedRoleId(selectedRoleId)
  }, [selectedRoleId])

  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const releaseShared = acquireSharedStyle()
    const style = document.createElement('style')
    style.setAttribute('data-no996-panorama', '')
    style.textContent = panoramaCss + '\n' + panoramaSharedCss
    document.head.appendChild(style)
    return () => {
      style.remove()
      releaseShared()
    }
  }, [])

  const saveKpi = (next: KpiDisplayState) => {
    setKpiMode(next)
    try { localStorage.setItem(`${storageKey}:kpi`, next) } catch { /* ignore */ }
  }
  const saveIntel = (next: IntelDisplayState) => {
    setIntelMode(next)
    try { localStorage.setItem(`${storageKey}:intel`, next) } catch { /* ignore */ }
  }
  const saveRail = (open: boolean) => {
    setRailOpen(open)
    try { localStorage.setItem(`${storageKey}:rail`, open ? 'open' : 'closed') } catch { /* ignore */ }
  }

  const measureEdges = () => {
    const root = boardRef.current
    if (!root) return
    setSvgSize({ w: root.clientWidth || 800, h: root.clientHeight || 420 })
    const departments = new Map(snapshot.departments.map((dept) =>
      [dept.id, anchorOf(deptRefs.current.get(dept.id) ?? null, root)] as const))
    setGeoms(buildEdgeGeoms(snapshot.edges, {
      boss: anchorOf(ownerRef.current, root),
      advisor: anchorOf(advisorRef.current, root),
      dispatcher: anchorOf(dispatcherRef.current, root),
      departments,
    }))
  }

  useLayoutEffect(() => {
    const raf = requestAnimationFrame(measureEdges)
    const ro = typeof ResizeObserver !== 'undefined' && boardRef.current
      ? new ResizeObserver(() => measureEdges())
      : null
    if (ro) {
      // Board height, width, card wrap and expanded department rows can all
      // move card edges without a window resize; keep measured paths attached.
      for (const el of [
        boardRef.current,
        ownerRef.current,
        advisorRef.current,
        dispatcherRef.current,
        ...deptRefs.current.values(),
      ]) {
        if (el) ro.observe(el)
      }
    }
    window.addEventListener('resize', measureEdges)
    return () => {
      cancelAnimationFrame(raf)
      ro?.disconnect()
      window.removeEventListener('resize', measureEdges)
    }
  }, [snapshot.edges, snapshot.departments, snapshot.agents, collapsedDepts, kpiMode, intelMode, railOpen])

  const agentsByDept = useMemo(() => groupAgentsByDept(snapshot.agents), [snapshot.agents])

  const toggleDept = (id: string) => {
    setCollapsedDepts((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const focusReviews = () => {
    if (!railOpen) saveRail(true)
    requestAnimationFrame(() => reviewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
  }

  const logs = useMemo(() => logsFromSnapshot(snapshot), [snapshot.activityLogs, snapshot.events])

  const paused = useReducedMotion
  const isDemo = snapshot.source === 'demo'
  const showMiniToolbar = shouldShowMiniToolbar({
    kpiMode,
    intelMode,
    telemetry: snapshot.telemetry,
    finalReport: snapshot.finalReport,
    railOpen,
  })

  const handleRoleClick = (roleId: string, trigger?: HTMLElement | null) => {
    setFocusedRoleId(roleId)
    onSelectRole(roleId, trigger)
  }

  return (
    <section
      className={`no996-pano wb-ui${paused ? ' is-paused' : ''}`}
      data-stage3-panorama=""
      aria-label="团队协作全景"
    >
      {/* Compact restore/report bar only when widgets are hidden or report ready */}
      <PanoramaMiniBar
        show={showMiniToolbar}
        kpiMode={kpiMode}
        intelMode={intelMode}
        hasTelemetry={Boolean(snapshot.telemetry)}
        hasFinalReport={Boolean(snapshot.finalReport?.ready)}
        pendingReviews={snapshot.kpi.pendingReviews}
        railOpen={railOpen}
        onShowKpi={() => saveKpi('dots')}
        onShowIntel={() => saveIntel('dots')}
        onOpenReport={() => setReportOpen(true)}
        onShowRail={() => saveRail(true)}
      />

      {/* Top 5 KPI cards (no glow bars; collapsible to dots or hidden) */}
      <PanoramaKpiGrid
        kpi={snapshot.kpi}
        telemetry={snapshot.telemetry}
        displayState={kpiMode}
        onChangeDisplayState={saveKpi}
        onOpenTeam={onOpenTeam}
        onOpenAssets={() => {
          if (onOpenPanel) onOpenPanel('no996.workbench-knowledge')
          else if (intelMode !== 'expanded') saveIntel('expanded')
        }}
        onFocusReviews={() => {
          if (onOpenTaskCenter) onOpenTaskCenter({ status: 'review' })
          else focusReviews()
        }}
        onFocusRunning={() => onOpenTaskCenter?.({ status: 'in_progress' })}
      />

      {/* Main layout: strict top-down flow + right rail */}
      <div className={`no996-pano__main${railOpen ? '' : ' is-rail-collapsed'}`}>
        <div className="no996-pano__centerCol">
          <PanoramaBoard
            snapshot={snapshot}
            agentsByDept={agentsByDept}
            collapsedDepts={collapsedDepts}
            focusedRoleId={focusedRoleId}
            geoms={geoms}
            svgSize={svgSize}
            boardRef={boardRef}
            ownerRef={ownerRef}
            advisorRef={advisorRef}
            dispatcherRef={dispatcherRef}
            deptRefs={deptRefs}
            onSelectRole={handleRoleClick}
            onToggleDept={toggleDept}
            onOpenDeptSkills={setActiveDeptSkills}
            onOpenTaskBoard={onOpenTaskBoard}
            onOpenCanvas={onOpenCanvas}
          />

          {snapshot.telemetry ? (
            <PanoramaIntelligenceStrip
              telemetry={snapshot.telemetry}
              isDemo={isDemo}
              displayState={intelMode}
              onChangeDisplayState={saveIntel}
              onOpenPanel={onOpenPanel}
            />
          ) : null}
        </div>

        {railOpen ? (
          <PanoramaActivityRail
            isDemo={isDemo}
            loading={telemetryLoading}
            reviews={snapshot.reviews}
            pendingCount={snapshot.kpi.pendingReviews}
            recentTasks={snapshot.recentTasks}
            logs={logs}
            paused={paused}
            showLogs={showLogs}
            snapshot={snapshot}
            storageKey={storageKey}
            onSelectRole={(id) => handleRoleClick(id)}
            onOpenTaskCenter={onOpenTaskCenter}
            onOpenPanel={onOpenPanel}
            onDecideReview={onDecideReview}
            onCollapseRail={() => saveRail(false)}
            reviewSectionRef={reviewSectionRef}
          />
        ) : null}
      </div>

      {/* Department real Skills dialog (reuses shared workbench-ui Dialog) */}
      <PanoramaDeptSkillsDialog
        activeDeptSkills={activeDeptSkills}
        onClose={() => setActiveDeptSkills(null)}
        onOpenPanel={onOpenPanel}
      />

      {/* Final report dialog */}
      <PanoramaReportDialog
        open={reportOpen}
        report={snapshot.finalReport}
        onClose={() => setReportOpen(false)}
      />
    </section>
  )
}
