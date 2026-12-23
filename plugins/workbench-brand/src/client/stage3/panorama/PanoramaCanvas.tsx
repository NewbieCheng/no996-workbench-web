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
import { PanoramaSourcesSheet } from './panels/PanoramaSourcesSheet.tsx'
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

export interface PanoramaCanvasProps {
  readonly snapshot: OrchestrationSnapshot
  readonly selectedRoleId?: string
  readonly storageKey?: string
  readonly telemetryLoading?: boolean
  readonly useReducedMotion?: boolean
  readonly onSelectRole: (roleId: string, trigger?: HTMLElement | null) => void
  readonly onDecideReview?: (reviewId: string, decision: 'approved' | 'rejected') => void
  readonly onOpenPanel?: (panelId: string) => void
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
  onOpenTeam,
  onOpenCanvas,
  onOpenTaskBoard,
}: PanoramaCanvasProps) {
  const boardRef = useRef<HTMLDivElement | null>(null)
  const ownerRef = useRef<HTMLDivElement | null>(null)
  const taskBoardRef = useRef<HTMLDivElement | null>(null)
  const reviewSectionRef = useRef<HTMLDivElement | null>(null)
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
  const [sourcesOpen, setSourcesOpen] = useState(false)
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
    style.textContent = panoramaCss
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
      taskBoard: anchorOf(taskBoardRef.current, root),
      departments,
    }))
  }

  useLayoutEffect(() => {
    const raf = requestAnimationFrame(measureEdges)
    const ro = typeof ResizeObserver !== 'undefined' && boardRef.current
      ? new ResizeObserver(() => measureEdges())
      : null
    if (ro && boardRef.current) ro.observe(boardRef.current)
    window.addEventListener('resize', measureEdges)
    return () => {
      cancelAnimationFrame(raf)
      ro?.disconnect()
      window.removeEventListener('resize', measureEdges)
    }
  }, [snapshot.edges, snapshot.departments, collapsedDepts, kpiMode, intelMode, railOpen])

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
          if (intelMode === 'hidden' || intelMode === 'dots') saveIntel('expanded')
          else setSourcesOpen(true)
        }}
        onFocusReviews={focusReviews}
        onFocusRunning={() => {}}
        onOpenSources={() => setSourcesOpen(true)}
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
            taskBoardRef={taskBoardRef}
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
            logs={logs}
            paused={paused}
            onSelectRole={(id) => handleRoleClick(id)}
            onOpenPanel={onOpenPanel}
            onDecideReview={onDecideReview}
            onCollapseRail={() => saveRail(false)}
            reviewSectionRef={reviewSectionRef}
          />
        ) : null}
      </div>

      {/* Sources side sheet */}
      <PanoramaSourcesSheet
        open={sourcesOpen}
        onClose={() => setSourcesOpen(false)}
        sources={snapshot.telemetry?.sources ?? []}
        onOpenPanel={onOpenPanel}
      />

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
