/**
 * 直播脚本结果卡片的受控头部：徽标、当前参数与结果操作。
 */
import { Icon } from '../icons.tsx'
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { durationLabelOf } from '../model.ts'
import type { ScriptDurationSummary } from '../timing.ts'
import type { ScriptDraftConfig } from '../types.ts'

export interface LiveResultHeaderProps {
  readonly productLabel: string
  readonly config: ScriptDraftConfig
  readonly resultOrigin: 'manual' | 'ai'
  readonly segmentsCount: number
  readonly productsCount: number
  /** Real per-segment timing summary; missing fields stay 待填写. */
  readonly durationSummary?: ScriptDurationSummary
  readonly onAddSegment: () => void
  readonly onOpenPrompter: () => void
  readonly onCopyAll: () => void
  /** Download the current live script as local Markdown. */
  readonly onDownload?: () => void
}

export function LiveResultHeader({
  productLabel,
  config,
  resultOrigin,
  segmentsCount,
  productsCount,
  durationSummary,
  onAddSegment,
  onOpenPrompter,
  onCopyAll,
  onDownload,
}: LiveResultHeaderProps) {
  const hint = segmentsCount
    ? resultOrigin === 'ai'
      ? '以下脚本由官方会话返回并回填，可继续手动编辑；未回传的时间码、留存曲线与评审不展示。'
      : '以下环节与口播由你在本页手动编辑；填写主题后可直接生成，结果会回填到这里。'
    : '手动添加直播环节后即可编辑提词稿与控场清单；也可以填好主题后直接生成。'
  return (
    <header className="slr-resultHead">
      <div className="slr-resultHead__info">
        <div className="slr-badges">
          <strong>{productLabel}</strong>
          <span>
            目标 {config.goal} · 平台 {config.platform} · {durationLabelOf('live', config.durationSec)}
          </span>
          <span className="slr-badge slr-badge--local">{resultOrigin === 'ai' ? 'AI 结果已回填' : '本地草稿'}</span>
          <span className="slr-badge">{resultOrigin === 'ai' ? '可继续手动编辑' : '手动编辑'}</span>
          {segmentsCount ? (
            <span className="slr-badge slr-badge--warn">{segmentsCount} 个环节</span>
          ) : null}
          {productsCount ? (
            <span className="slr-badge">{productsCount} 个手写商品</span>
          ) : null}
          {durationSummary && segmentsCount ? (
            <span className="slr-timechip" title={durationSummary.basisNote}>
              {durationSummary.totalLabel}
            </span>
          ) : null}
        </div>
        <p className="slr-resultHead__hint">{hint}</p>
      </div>
      <div className="slr-resultHead__actions">
        <Button variant="primary" size="sm" onClick={onAddSegment}>
          <Icon name="plus" size={13} />
          添加环节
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
        {onDownload ? (
          <Button size="sm"
            disabled={!segmentsCount}
            title="下载当前直播脚本为本地 Markdown 文件"
            onClick={onDownload}
          >
            <Icon name="download" size={13} />
            下载
          </Button>
        ) : null}
      </div>
    </header>
  )
}
