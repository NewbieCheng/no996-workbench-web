import type { RefObject } from 'react'
import { Check, ChevronDown, Code2, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react'
import type { DemoEngineState } from '../orchestration/demoEngine.ts'
import type { OrchestrationScenario } from '../orchestration/types.ts'
import { resolveDemoScenarioLabel, resolveDemoScenarioOptions } from './model.ts'

export interface DemoBarProps {
  readonly demoState: DemoEngineState
  readonly demoPlaying: boolean
  readonly demoLoop: boolean
  readonly scenarioMenuOpen: boolean
  readonly demoScenarioId: string
  readonly customScenario: OrchestrationScenario | null
  readonly activeScenario: OrchestrationScenario
  readonly scenarioMenuRef: RefObject<HTMLDivElement>
  readonly onStepBack: () => void
  readonly onStepForward: () => void
  readonly onReset: () => void
  readonly onTogglePlaying: () => void
  readonly onToggleLoop: (checked: boolean) => void
  readonly onToggleScenarioMenu: () => void
  readonly onSelectScenario: (id: string) => void
  readonly onOpenEditor: () => void
}

/** Controlled pure-frontend demo playback bar (scripted data only, never a model call). */
export function DemoBar({
  demoState,
  demoPlaying,
  demoLoop,
  scenarioMenuOpen,
  demoScenarioId,
  customScenario,
  activeScenario,
  scenarioMenuRef,
  onStepBack,
  onStepForward,
  onReset,
  onTogglePlaying,
  onToggleLoop,
  onToggleScenarioMenu,
  onSelectScenario,
  onOpenEditor,
}: DemoBarProps) {
  const options = resolveDemoScenarioOptions(customScenario)
  return (
    <div
      data-stage3-demo-bar=""
      role="toolbar"
      aria-label="演示模式控制台"
      className="no996-s3__demoBarInline"
    >
      <span className="no996-s3__demoBarBadge">
        演示 {demoState.stageIndex + 1}/{demoState.scenario.stages.length}
      </span>
      <button type="button" className="no996-s3__btn no996-s3__btn--small" onClick={onStepBack} aria-label="上一步"><SkipBack size={12} /></button>
      <button type="button" className="no996-s3__btn no996-s3__btn--small" data-stage3-demo-play="" onClick={onTogglePlaying} aria-label={demoPlaying ? '暂停' : '播放'}>
        {demoPlaying ? <Pause size={12} /> : <Play size={12} />}
        <span>{demoPlaying ? '暂停' : '播放'}</span>
      </button>
      <button type="button" className="no996-s3__btn no996-s3__btn--small" data-stage3-demo-next="" onClick={onStepForward} aria-label="下一步"><SkipForward size={12} /></button>
      <button type="button" className="no996-s3__btn no996-s3__btn--small" onClick={onReset} aria-label="重置"><RotateCcw size={12} /></button>
      <label className="no996-s3__demoBarLoop">
        <input type="checkbox" checked={demoLoop} onChange={(e) => onToggleLoop(e.currentTarget.checked)} />
        <span>循环</span>
      </label>
      <div ref={scenarioMenuRef} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
        <button
          type="button"
          aria-label="切换演示剧本"
          aria-haspopup="listbox"
          aria-expanded={scenarioMenuOpen}
          onClick={onToggleScenarioMenu}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 5, height: 26, borderRadius: 999,
            border: '1px solid var(--s3-border)', background: 'var(--s3-surface)', color: 'var(--s3-ink)',
            fontSize: 11.5, fontWeight: 500, padding: '0 9px', cursor: 'pointer', whiteSpace: 'nowrap',
          }}
        >
          <span>{resolveDemoScenarioLabel(demoScenarioId, customScenario, activeScenario)}</span>
          <ChevronDown size={12} strokeWidth={2} style={{ opacity: 0.7, transform: scenarioMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 140ms ease' }} />
        </button>
        {scenarioMenuOpen ? (
          <div
            role="listbox"
            aria-label="演示剧本列表"
            style={{
              position: 'absolute', left: 0, bottom: 'calc(100% + 8px)', zIndex: 90,
              minWidth: 180, padding: 4, borderRadius: 12,
              border: '1px solid var(--s3-border)', background: 'var(--s3-surface)',
              boxShadow: '0 14px 36px rgba(15, 23, 42, 0.14)',
              display: 'flex', flexDirection: 'column', gap: 2,
            }}
          >
            {options.map((opt) => {
              const isSelected = demoScenarioId === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`no996-s3__archItem${isSelected ? ' is-selected' : ''}`}
                  style={{ padding: '6px 9px', borderRadius: 8, fontSize: 12, gap: 6, whiteSpace: 'nowrap' }}
                  onClick={() => onSelectScenario(opt.id)}
                >
                  <span style={{ flex: 1, fontWeight: isSelected ? 600 : 500 }}>{opt.label}</span>
                  {isSelected ? <Check size={13} strokeWidth={2.2} /> : null}
                </button>
              )
            })}
          </div>
        ) : null}
      </div>
      <button type="button" className="no996-s3__btn no996-s3__btn--small" data-stage3-demo-edit="" onClick={onOpenEditor}>
        <Code2 size={12} />
        <span>替换剧本 JSON</span>
      </button>
    </div>
  )
}
