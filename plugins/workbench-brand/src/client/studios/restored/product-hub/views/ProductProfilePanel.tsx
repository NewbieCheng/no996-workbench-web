/**
 * 选中产品档案与三阶段成果卡（受控视图）。
 */
import { AlertTriangle } from 'lucide-react'
import { Button, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { PRODUCT_INTRO_LIMIT } from '../model.ts'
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
  readonly introText: string
  readonly missingMaterialRefIds?: readonly string[]
  readonly stageSummaries: readonly ProductStageSummary[]
  readonly onOpenSummary: (step: AnalysisStep) => void
  readonly onOpenPrev: (step: AnalysisStep) => void
  readonly onOpenSupplement: () => void
  readonly onOpenSource: () => void
  readonly onIntroChange: (value: string) => void
  readonly onRemoveMissingMaterial?: (id: string) => void
}) {
  const {
    form, selectedProductRef, currentRow, profileState, supplementSummary, stageSummaries,
    introText, missingMaterialRefIds = [], onOpenSummary, onOpenPrev, onOpenSupplement,
    onOpenSource, onIntroChange, onRemoveMissingMaterial,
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
        <p className="ph-hint" data-product-draft-scope="">
          本地单份草稿：当前空间仅有 1 份可跨刷新恢复的产品草稿；知识库产品引用为只读线索，本页不创建或保存产品记录。
        </p>
        {missingMaterialRefIds.length > 0 ? (
          <div className="ph-gate ph-gate--warn" role="alert" data-product-missing-refs={missingMaterialRefIds.length}>
            <AlertTriangle size={13} aria-hidden="true" />
            <span>
              草稿引用了 {missingMaterialRefIds.length} 项当前空间不可用的资料：{missingMaterialRefIds.join('、')}。
              请先移除或重新选择；未移除前 AI 执行与带入对话会被阻止。
            </span>
            {onRemoveMissingMaterial
              ? missingMaterialRefIds.map((id) => (
                  <Button
                    key={id}
                    variant="secondary"
                    size="sm"
                    onClick={() => onRemoveMissingMaterial(id)}
                    data-product-remove-missing-ref={id}
                  >
                    移除 {id}
                  </Button>
                ))
              : null}
          </div>
        ) : null}
        <div className="ph-introEditor" data-product-intro-editor="">
          <TextArea
            label="产品介绍（可直接手改，仅写已知事实）"
            hint={`${introText.length}/${PRODUCT_INTRO_LIMIT} · 只写是什么、适用场景与有据特点；不补销量、疗效、认证或口碑。手改只影响本字段，不覆盖规格与依据。`}
            rows={3}
            value={introText}
            maxLength={PRODUCT_INTRO_LIMIT}
            spellCheck={false}
            placeholder="例如：一款 330 mL 罐装青柚风味饮品。"
            data-product-intro=""
            onChange={(event) => onIntroChange(event.currentTarget.value)}
          />
          <p className="ph-hint">
            当前没有独立的「产品介绍」生成动作；可手改，或在阶段 1 母文档中使用「指哪改」带入原生对话。原始资料与已验证依据保留在资料摘录和阶段文档中。
          </p>
        </div>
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
      <p className="ph-hint" data-product-cross-page-unavailable="">
        用于创作：当前宿主未提供把已确认介绍、洞察或卖点带入其他创作页资料栏的跨页交接接口，
        本页不显示假入口；可先导出 Markdown、复制正文或使用「仅带到 AI 对话」，不会自动写入目标页或母档。
      </p>
    </section>
  )
}
