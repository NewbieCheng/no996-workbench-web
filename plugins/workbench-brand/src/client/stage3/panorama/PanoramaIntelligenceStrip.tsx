import { BookOpen, Brain, ChevronDown, ChevronUp, ExternalLink, X } from 'lucide-react'
import { GlassPanel, KitButton } from '../../design-kit/index.ts'
import { Chip } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import type { WorkspaceTelemetrySnapshot } from '../orchestration/types.ts'

export type IntelDisplayState = 'expanded' | 'dots' | 'hidden'

export interface PanoramaIntelligenceStripProps {
  readonly telemetry: WorkspaceTelemetrySnapshot
  readonly isDemo: boolean
  readonly displayState: IntelDisplayState
  readonly onChangeDisplayState: (next: IntelDisplayState) => void
  readonly onOpenPanel?: (panelId: string) => void
}

export function PanoramaIntelligenceStrip({
  telemetry,
  displayState,
  onChangeDisplayState,
  onOpenPanel,
}: PanoramaIntelligenceStripProps) {
  if (displayState === 'hidden') return null

  const { memory, knowledge } = telemetry
  const memTone = memory.state === 'connected'
    ? memory.paused ? 'warn' : memory.nativeOnline ? 'ok' : 'neutral'
    : 'warn'
  const memLabel = memory.state !== 'connected'
    ? memory.state === 'unconfigured' ? '未配置' : '未连接'
    : memory.paused ? '已暂停' : memory.nativeOnline ? '在线' : '待机'

  const kbTone = knowledge.state === 'connected' ? 'ok' : knowledge.state === 'error' ? 'danger' : 'warn'
  const kbLabel = knowledge.state === 'connected'
    ? knowledge.readOnly ? '只读' : '在线'
    : knowledge.state === 'error' ? '异常' : knowledge.state === 'unconfigured' ? '未初始化' : '未连接'

  const stages = memory.lastTurnStages ?? { retrieved: 0, assembled: 0, carried: 0, referenced: 0 }

  if (displayState === 'dots') {
    return (
      <div className="no996-pano__dotsBar" data-pano-intel-mode="dots" role="region" aria-label="记忆与知识库">
        <button
          type="button"
          className="no996-pano__dotPill"
          onClick={() => onOpenPanel?.('no996.workbench-memory')}
          title={`MyBrain 记忆：${memory.documentCount} 条 · 检索 ${stages.retrieved} / 组装 ${stages.assembled} / 携带 ${stages.carried} / 引用 ${stages.referenced}`}
        >
          <span
            className={`no996-pano__statusDot${memory.nativeOnline && !memory.paused ? ' is-pulse' : ''}`}
            style={{ '--dot-color': memory.nativeOnline ? 'var(--pano-emerald)' : 'var(--pano-amber)' } as any}
            aria-hidden="true"
          />
          <Brain size={12} strokeWidth={1.9} aria-hidden="true" />
          <span>MyBrain</span>
          <strong>{memory.documentCount}</strong>
          <span className="no996-pano__dotSub">{stages.retrieved}→{stages.referenced}</span>
        </button>

        <button
          type="button"
          className="no996-pano__dotPill"
          onClick={() => onOpenPanel?.('no996.workbench-knowledge')}
          title={`${knowledge.libraryName || '知识库'}：${knowledge.documentCount} 篇 · ${knowledge.projectCount} 项目 · ${knowledge.skillCount} Skill`}
        >
          <span
            className="no996-pano__statusDot"
            style={{ '--dot-color': knowledge.state === 'connected' ? 'var(--pano-teal)' : 'var(--pano-amber)' } as any}
            aria-hidden="true"
          />
          <BookOpen size={12} strokeWidth={1.9} aria-hidden="true" />
          <span>{knowledge.libraryName || '知识库'}</span>
          <strong>{knowledge.documentCount}</strong>
          <span className="no996-pano__dotSub">{knowledge.skillCount} Skill</span>
        </button>

        <button
          type="button"
          className="no996-pano__collapseIconBtn"
          onClick={() => onChangeDisplayState('expanded')}
          title="展开详情"
          aria-label="展开记忆与知识库详情"
        >
          <ChevronDown size={13} />
        </button>
        <button
          type="button"
          className="no996-pano__collapseIconBtn"
          onClick={() => onChangeDisplayState('hidden')}
          title="隐藏"
          aria-label="隐藏记忆与知识库"
        >
          <X size={12} />
        </button>
      </div>
    )
  }

  return (
    <div className="no996-pano__kpiWrap" data-pano-intel-mode="expanded">
      <div className="no996-pano__intelGrid" role="region" aria-label="记忆与知识库联动">
        <GlassPanel>
          <div className="no996-pano__intelCard">
            <div className="no996-pano__intelHead">
              <span className="no996-pano__intelTitle">
                <Brain size={14} strokeWidth={1.8} aria-hidden="true" />
                <span>MyBrain</span>
                <Chip tone={memTone}>{memLabel}</Chip>
              </span>
              {onOpenPanel ? (
                <KitButton variant="ghost" size="icon-sm" onClick={() => onOpenPanel('no996.workbench-memory')} aria-label="打开记忆面板" title="打开记忆面板">
                  <ExternalLink size={12} />
                </KitButton>
              ) : null}
            </div>
            <div className="no996-pano__stageChain" aria-label="记忆召回阶段链">
              <div className="no996-pano__stageCell"><strong>{stages.retrieved}</strong><span>检索</span></div>
              <div className="no996-pano__stageCell"><strong>{stages.assembled}</strong><span>组装</span></div>
              <div className="no996-pano__stageCell"><strong>{stages.carried}</strong><span>携带</span></div>
              <div className="no996-pano__stageCell"><strong>{stages.referenced}</strong><span>引用</span></div>
            </div>
            <div className="no996-pano__intelMeta">
              <Chip>{memory.documentCount} 记忆</Chip>
              <Chip tone={memory.pendingProposals > 0 ? 'warn' : 'neutral'}>{memory.pendingProposals} 提案</Chip>
              <Chip>{memory.shortNotesCount} 摘记</Chip>
            </div>
          </div>
        </GlassPanel>

        <GlassPanel>
          <div className="no996-pano__intelCard">
            <div className="no996-pano__intelHead">
              <span className="no996-pano__intelTitle">
                <BookOpen size={14} strokeWidth={1.8} aria-hidden="true" />
                <span>{knowledge.libraryName || '知识库'}</span>
                <Chip tone={kbTone}>{kbLabel}</Chip>
              </span>
              {onOpenPanel ? (
                <KitButton variant="ghost" size="icon-sm" onClick={() => onOpenPanel('no996.workbench-knowledge')} aria-label="打开知识库面板" title="打开知识库面板">
                  <ExternalLink size={12} />
                </KitButton>
              ) : null}
            </div>
            <div className="no996-pano__intelMeta">
              <Chip>{knowledge.documentCount} 文档</Chip>
              <Chip>{knowledge.projectCount} 项目</Chip>
              <Chip>{knowledge.skillCount} Skill</Chip>
            </div>
            {knowledge.recentChanges.length > 0 ? (
              <div className="no996-pano__changeList">
                {knowledge.recentChanges.slice(0, 2).map((ch) => (
                  <div key={ch.id} className="no996-pano__changeItem">
                    <span title={ch.label}>{ch.label}</span>
                    <span>{ch.at || ch.type}</span>
                  </div>
                ))}
              </div>
            ) : (
              <span style={{ fontSize: 11, color: 'var(--s3-ink-3)' }}>暂无近期变更</span>
            )}
          </div>
        </GlassPanel>
      </div>
      <div className="no996-pano__kpiCornerActions">
        <button type="button" className="no996-pano__collapseIconBtn" onClick={() => onChangeDisplayState('dots')} title="收起为圆点" aria-label="收起记忆与知识库为圆点">
          <ChevronUp size={13} />
        </button>
        <button type="button" className="no996-pano__collapseIconBtn" onClick={() => onChangeDisplayState('hidden')} title="隐藏" aria-label="隐藏记忆与知识库">
          <X size={12} />
        </button>
      </div>
    </div>
  )
}
