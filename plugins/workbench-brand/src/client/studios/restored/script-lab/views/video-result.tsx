/**
 * 视频脚本结果卡片的受控头部、视图页签与拆解内容。
 */
import { StudioSection, StudioSteps } from '../../shared/studio-ui.tsx'
import {
  Button,
  Segmented,
  type SegmentedOption,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { Icon } from '../icons.tsx'
import {
  durationLabelOf,
  resolveStructures,
  splitStructureText,
  structureSummaryLines,
} from '../model.ts'
import type { ScriptDurationSummary } from '../timing.ts'
import type { RestoredVideoSegment, ScriptDraftConfig } from '../types.ts'
import { withSectionHint } from './section-hint.ts'

export type ScriptOutputTab = 'script' | 'storyboard' | 'breakdown'

export interface OutputTabOption {
  readonly id: ScriptOutputTab
  readonly label: string
}

export interface VideoResultHeaderProps {
  readonly productLabel: string
  readonly config: ScriptDraftConfig
  readonly resultOrigin: 'manual' | 'ai'
  readonly segmentsCount: number
  /** Real per-segment timing summary; missing fields stay 待填写. */
  readonly durationSummary?: ScriptDurationSummary
  /** False when segments exist but none has real spoken copy yet. */
  readonly hasSpoken?: boolean
  readonly outputTabs: readonly OutputTabOption[]
  readonly activeOutputTab: ScriptOutputTab
  readonly resultHint: string
  readonly onSelectTab: (tab: ScriptOutputTab) => void
  readonly onAddSegment: () => void
  readonly onOpenPrompter: () => void
  readonly onCopyAll: () => void
  /** Copies only the spoken paragraphs of the current draft. */
  readonly onCopySpoken?: () => void
  /** Offers a local download only when a real spoken draft exists. */
  readonly onDownload?: () => void
}

export function VideoResultHeader({
  productLabel,
  config,
  resultOrigin,
  segmentsCount,
  durationSummary,
  hasSpoken = true,
  outputTabs,
  activeOutputTab,
  resultHint,
  onSelectTab,
  onAddSegment,
  onOpenPrompter,
  onCopyAll,
  onCopySpoken,
  onDownload,
}: VideoResultHeaderProps) {
  const canCopySpoken = segmentsCount > 0 && hasSpoken
  const tabOptions: readonly SegmentedOption<ScriptOutputTab>[] = outputTabs.map((tab) => ({
    value: tab.id,
    label: tab.label,
  }))
  return (
    <>
      <div className="slr-output__head">
        <div className="slr-tabs">
          <Segmented
            size="sm"
            appearance="toolbar"
            value={activeOutputTab}
            options={tabOptions}
            onChange={onSelectTab}
            ariaLabel="结果视图"
          />
        </div>
        <div className="slr-output__actions">
          <Button variant="primary" size="sm"
            onClick={onAddSegment}
          >
            <Icon name="plus" size={13} />
            添加分镜
          </Button>
          <Button size="sm"
            disabled={!segmentsCount}
            onClick={onOpenPrompter}
          >
            <Icon name="expand" size={13} />
            全屏提词器
          </Button>
          <Button size="sm"
            disabled={!segmentsCount}
            onClick={onCopyAll}
          >
            <Icon name="copy" size={13} />
            复制全文
          </Button>
          {onCopySpoken && canCopySpoken ? (
            <Button size="sm"
              title="只复制当前口播正文，不带画面提示与参考稿"
              onClick={onCopySpoken}
            >
              <Icon name="copy" size={13} />
              复制正文
            </Button>
          ) : null}
          {onDownload && canCopySpoken ? (
            <Button size="sm"
              title="下载当前口播稿为本地 Markdown 文件"
              onClick={onDownload}
            >
              <Icon name="download" size={13} />
              下载
            </Button>
          ) : null}
        </div>
      </div>

      <div className="slr-output__meta">
        <strong>{productLabel}</strong>
        <span>
          目标 {config.goal} · 平台 {config.platform} · {durationLabelOf('video', config.durationSec)}
        </span>
        <span className="slr-badge slr-badge--local">
          {resultOrigin === 'ai' ? 'AI 结果已回填' : '本地草稿'}
        </span>
        <span className="slr-badge">{resultOrigin === 'ai' ? '可继续手动编辑' : '手动编辑'}</span>
        {segmentsCount ? <span className="slr-badge slr-badge--warn">{segmentsCount} 段分镜</span> : null}
        {durationSummary && segmentsCount ? (
          <span className="slr-timechip" title={durationSummary.basisNote}>
            {durationSummary.totalLabel}
          </span>
        ) : null}
      </div>
      <p className="slr-output__hint">{resultHint}</p>
    </>
  )
}

export interface VideoBreakdownViewProps {
  readonly config: ScriptDraftConfig
  /** 爆款复刻第一步的 AI 拆解行；为空时只显示叙事结构参考。 */
  readonly breakdown?: readonly RestoredVideoSegment[]
  /** 用户自己的素材正文，用于素材对照。 */
  readonly material?: string
}

export function VideoBreakdownView({ config, breakdown = [], material = '' }: VideoBreakdownViewProps) {
  const videoStructures = resolveStructures('video', config.goal)
  const selectedVideoStructure = videoStructures.find((item) => item.id === config.structureId) ?? videoStructures[0]
  const isCustomVideoStructure = config.structureId === 'custom'
  const customVideoNames = splitStructureText(config.customStructure)
  const breakdownLines = structureSummaryLines(config)
  return (
    <div className="slr-breakdown-view">
      <StudioSection
        title="参考稿拆解"
        {...withSectionHint('结构参考，非生成结果；当前不显示伪造的时间码与指标')}
        badge="拆解参考"
      >
        <StudioSteps
          steps={breakdownLines.length
            ? breakdownLines.map((line) => line.name)
            : ['选择结构后查看拆解']}
          active={-1}
        />
        <div className="slr-breakdown" role="region" aria-label="结构拆解">
          <div className="slr-breakdown__head">
            <b>
              {isCustomVideoStructure
                ? `自定义结构（${customVideoNames.length} 段）`
                : selectedVideoStructure
                  ? `${selectedVideoStructure.name}：${selectedVideoStructure.summary}`
                  : '未选择结构'}
            </b>
            <span>按当前结构说明每一段做什么；不等同于对参考稿的逐段识读。</span>
          </div>
          {breakdownLines.length ? (
            <ol className="slr-breakdown__list">
              {breakdownLines.map((seg, index) => (
                <li key={`${seg.name}-${index}`} className="slr-breakdown__item">
                  <span className="slr-breakdown__name">
                    {String(index + 1).padStart(2, '0')} {seg.name}
                  </span>
                  <span className="slr-breakdown__purpose">{seg.purpose}</span>
                  {typeof seg.share === 'number' ? (
                    <span className="slr-breakdown__share">{Math.round(seg.share * 100)}%</span>
                  ) : (
                    <span className="slr-breakdown__share">参考</span>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p className="slr-breakdown__purpose">
              {isCustomVideoStructure ? '在左侧输入环节名称，或点快捷添加。' : '选择「自定义」后可自定义环节。'}
            </p>
          )}
        </div>
        <p className="slr-form__group-hint">
          把参考稿贴到左侧「参考口播全文」，再对照下面的素材生成自己的口播稿；不会复制参考稿中的身份、数字与措辞。
        </p>
      </StudioSection>

      {breakdown.length ? (
        <StudioSection title="参考稿逐段拆解" {...withSectionHint('AI 拆解结果：原文摘录仅供对照，只借鉴表达机制')} badge="拆解参考">
          <ol className="slr-breakdown__list">
            {breakdown.map((seg, index) => (
              <li key={`${seg.id}-${index}`} className="slr-breakdown__item">
                <span className="slr-breakdown__name">
                  {String(index + 1).padStart(2, '0')} {seg.name.trim() || '未命名段'}
                </span>
                {seg.purpose.trim() ? <span className="slr-breakdown__purpose">作用：{seg.purpose.trim()}</span> : null}
                {seg.spoken.trim() ? <span className="slr-breakdown__purpose">原文摘录：{seg.spoken.trim()}</span> : null}
                {seg.visual.trim() ? <span className="slr-breakdown__purpose">可借鉴机制：{seg.visual.trim()}</span> : null}
              </li>
            ))}
          </ol>
          <p className="slr-form__group-hint">写稿时只迁移结构与机制；参考稿里的身份、数字与原句不要写进你的成稿。</p>
        </StudioSection>
      ) : (
        <StudioSection title="参考稿逐段拆解" {...withSectionHint('先在左侧粘贴参考稿并点「拆解参考稿」')} badge="未拆解">
          <p className="slr-form__group-hint">
            尚未拆解。请在左侧「爆款复刻」粘贴参考口播全文后点「拆解参考稿」；拆解完成后再用你自己的素材写稿。
          </p>
        </StudioSection>
      )}

      <StudioSection title="素材对照" {...withSectionHint('借什么表达机制 → 换成我哪份材料')} badge="原创材料">
        <div role="group" aria-label="参考稿（仅用于拆解）">
          <div className="slr-quote">
            {config.refCompetitor.trim()
              ? <p>{config.refCompetitor.trim()}</p>
              : <p className="slr-quote__empty">尚未填写参考稿；请在左侧「爆款复刻」的参考稿区粘贴全文。</p>}
          </div>
        </div>
        <div role="group" aria-label="我的素材（主题 / 人群 / 卖点 / 痛点）">
          <ul className="slr-mapping">
            {material.trim() ? (
              <li><b>我的素材</b><span>{material.trim()}</span></li>
            ) : null}
            {config.product.trim() ? (
              <li><b>主题</b><span>{config.product.trim()}</span></li>
            ) : null}
            {config.audience.trim() ? (
              <li><b>人群</b><span>{config.audience.trim()}</span></li>
            ) : null}
            {config.sellingPoints.trim() ? (
              <li><b>卖点</b><span>{config.sellingPoints.trim()}</span></li>
            ) : null}
            {config.pain.trim() ? (
              <li><b>痛点</b><span>{config.pain.trim()}</span></li>
            ) : null}
            {!config.product.trim() && !config.audience.trim() && !config.sellingPoints.trim() && !config.pain.trim() ? (
              <li>
                <span className="slr-quote__empty">
                  尚未填写自己的素材；可先在左侧填写主题，或在「更多设置」补充人群、卖点与痛点。
                </span>
              </li>
            ) : null}
          </ul>
        </div>
      </StudioSection>
    </div>
  )
}
