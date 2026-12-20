/** Honest placeholder for the 15 studio pages not implemented in this delivery. */
import { StudioFrame } from './StudioFrame.tsx'
import type { StudioActions, StudioPageDefinition } from './types.ts'

export interface StudioPlaceholderProps {
  readonly page: StudioPageDefinition
  readonly actions?: StudioActions
  readonly injectStyle?: boolean
}

export function StudioPlaceholder({ page, actions, injectStyle = true }: StudioPlaceholderProps) {
  return (
    <StudioFrame page={page} onBack={actions?.onBack} injectStyle={injectStyle}>
      <div className="no996-studio__placeholder" data-studio-placeholder="true">
        <span className="no996-studio__placeholderBadge">占位 · 尚未接入</span>
        <h2 data-studio-placeholder-title="">「{page.label}」目前只有入口清单，没有可用交互</h2>
        <p>
          本页不会生成、提交、保存或发布任何内容，也不会自动填充示例资料；在后续工单接入前请勿把它当作可用工具。
        </p>
        <p className="no996-studio__hint" data-studio-placeholder-note="">
          {page.availabilityNote}
        </p>
      </div>
    </StudioFrame>
  )
}
