/**
 * 选中产品档案与三阶段成果卡（受控视图）。
 */
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { ProductStageSummary } from '../summary-cards.tsx'
import { ProductStageSummaries } from '../summary-cards.tsx'
import type { ProductListRow, AnalysisStep, ProductHubForm } from '../types.ts'
import type { StudioReference } from '../../../types.ts'
import type { ProfileState } from '../view-model.ts'
import { ProductStageRoute } from './ProductStageRoute.tsx'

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
    <section className="ph-dossier" id="ph-dossier" aria-label="当前产品档案与三阶段分析">
      <header className="ph-dossierHead">
        <div className="ph-dossierHeading">
          <p className="ph-overline">
            <span>02</span> 当前档案 <i>／ PRODUCT DOSSIER</i>
          </p>
          <h2 className="ph-dossierName">{form.name.trim() || selectedProductRef?.label || '未命名产品'}</h2>
          <p className="ph-eyebrow">
            {currentRow?.subtitle || (selectedProductRef ? '当前空间产品档案' : '本地新建草稿')} ／ 产品档案
          </p>
        </div>
        <div className="ph-dossierProgress">
          <span className="ph-dossierProgressLabel">分析进度</span>
          <span className="ph-dossierProgressValue" data-product-analysis-progress="">
            {profileState.confirmedStages}/3 已确认
          </span>
          <span className={`ph-state is-${profileState.tone}`} data-product-profile-state="">
            {profileState.label}
          </span>
        </div>
      </header>
      <div className="ph-profile" data-product-profile="">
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
          <span className="ph-profileActionsLabel">档案维护</span>
          <Button
            variant="secondary"
            size="sm"
            onClick={onOpenSupplement}
            data-product-open-supplement=""
          >
            补充资料
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={onOpenSource}
            data-product-open-source=""
          >
            查看资料摘录
          </Button>
        </div>
      </div>
      <ProductStageRoute items={stageSummaries} onOpen={onOpenSummary} />
      <section className="ph-artifacts" aria-label="三份独立成果档案">
        <header className="ph-sectionHead">
          <div>
            <p className="ph-overline">
              <span>04</span> 成果档案 <i>／ ARTIFACTS</i>
            </p>
            <h3 className="ph-sectionTitle">三份独立档案</h3>
          </div>
          <p className="ph-sectionNote">点成果卡在弹窗中查看、编辑和确认；导出与归档需在卡内显式操作。</p>
        </header>
        <ProductStageSummaries
          items={stageSummaries}
          onOpen={onOpenSummary}
          onOpenPrev={onOpenPrev}
        />
      </section>
      <p className="ph-hint ph-sourceLine" data-product-source-line="">
        资料来源：{form.seed
          ? `${form.seed.sourceLabel || '预置示例'}（示例 · 待确认）`
          : selectedProductRef
            ? `${selectedProductRef.label}${selectedProductRef.version ? `（${selectedProductRef.version}）` : ''}`
            : '本地新建草稿（粘贴介绍或补充资料）'}
        {form.materialRefIds.length > 0 ? ` · 引用素材 ${form.materialRefIds.length} 项` : ''}
      </p>
    </section>
  )
}
