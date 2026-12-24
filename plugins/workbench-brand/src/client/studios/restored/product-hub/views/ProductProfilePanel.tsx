/**
 * 选中产品档案与三张阶段成果卡（受控视图）。
 */
import { StudioSection } from '../../shared/studio-ui.tsx'
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { ProductStageSummary } from '../summary-cards.tsx'
import { ProductStageSummaries } from '../summary-cards.tsx'
import type { ProductListRow, AnalysisStep, ProductHubForm } from '../types.ts'
import type { StudioReference } from '../../../types.ts'
import type { ProfileState } from '../view-model.ts'

export function ProductProfilePanel(props: {
  readonly form: ProductHubForm
  readonly selectedProductRef: StudioReference | null
  readonly currentRow: ProductListRow | null
  readonly profileState: ProfileState
  readonly supplementSummary: string
  readonly stageSummaries: readonly ProductStageSummary[]
  readonly onOpenSummary: (step: AnalysisStep) => void
  readonly onOpenPrev: (step: AnalysisStep) => void
  readonly onOpenSupplement: () => void
  readonly onOpenSource: () => void
}) {
  const {
    form, selectedProductRef, currentRow, profileState, supplementSummary, stageSummaries,
    onOpenSummary, onOpenPrev, onOpenSupplement, onOpenSource,
  } = props
  return (
    <StudioSection
      title="产品档案"
      subtitle="母文档 → 用户画像与消费场景 → 核心卖点；每一步确认后才能进入下一步。点成果卡在弹窗中查看、编辑和确认。"
      badge={<span data-product-analysis-progress="">{profileState.confirmedStages}/3 已确认</span>}
      className="ph-archive"
    >
      <div className="ph-profile" data-product-profile="">
        <div className="ph-profileHead">
          <div className="ph-profileHeading">
            <h3 className="ph-profileName">{form.name.trim() || selectedProductRef?.label || '未命名产品'}</h3>
            <p className="ph-eyebrow">{currentRow?.subtitle || (selectedProductRef ? '当前空间产品档案' : '本地新建草稿')} ／ 产品档案</p>
          </div>
          <span className={`ph-state is-${profileState.tone}`} data-product-profile-state="">
            {profileState.label}
          </span>
        </div>
        <dl className="ph-profileMeta">
          <div>
            <dt>类别</dt>
            <dd>{currentRow?.category ?? '未分类'}</dd>
          </div>
          <div>
            <dt>规格</dt>
            <dd title={form.specs.trim() || undefined}>{form.specs.trim() || currentRow?.spec || '未填写'}</dd>
          </div>
          <div>
            <dt>档案状态</dt>
            <dd>{profileState.confirmedStages}/3 阶段已确认</dd>
          </div>
          <div>
            <dt>补充资料</dt>
            <dd>{supplementSummary}</dd>
          </div>
        </dl>
        <div className="ph-profileActions">
          <Button
            variant="outline"
            size="sm"
            className="rv-btn rv-btn--sm"
            onClick={onOpenSupplement}
            data-product-open-supplement=""
          >
            补充资料
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rv-btn rv-btn--sm"
            onClick={onOpenSource}
            data-product-open-source=""
          >
            查看资料摘录
          </Button>
        </div>
      </div>
      <ProductStageSummaries
        items={stageSummaries}
        onOpen={onOpenSummary}
        onOpenPrev={onOpenPrev}
      />
      <p className="ph-hint" data-product-source-line="">
        资料来源：{form.seed
          ? `${form.seed.sourceLabel || '预置示例'}（示例 · 待确认）`
          : selectedProductRef
            ? `${selectedProductRef.label}${selectedProductRef.version ? `（${selectedProductRef.version}）` : ''}`
            : '本地新建草稿（粘贴介绍或补充资料）'}
        {form.materialRefIds.length > 0 ? ` · 引用素材 ${form.materialRefIds.length} 项` : ''}
      </p>
    </StudioSection>
  )
}
