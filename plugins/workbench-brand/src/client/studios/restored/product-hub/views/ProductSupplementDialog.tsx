/**
 * 补充资料弹窗：产品事实字段、已验证知识库引用与素材引用，内嵌自由输入识别面板。
 * 受控视图；知识库/草稿写入由页面回调完成。
 */
import { Button, CheckboxGroup, Dialog, Input, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { PRODUCT_LIMITS } from '../../../pages/foundation-model.ts'
import type { StudioReference } from '../../../types.ts'
import { PRODUCT_INTRO_LIMIT } from '../model.ts'
import {
  PRODUCT_CERTIFICATES_PLACEHOLDER,
  PRODUCT_NAME_PLACEHOLDER,
  PRODUCT_PRICE_PLACEHOLDER,
  PRODUCT_SPECS_PLACEHOLDER,
} from '../examples.ts'
import { ProductIntakePanel, type ProductIntakePanelProps } from '../extraction-panel.tsx'
import type { ProductHubForm } from '../types.ts'

export function ProductSupplementDialog(props: {
  readonly form: ProductHubForm
  readonly verifiedRel: string
  readonly hostMaterials: readonly StudioReference[]
  readonly missingMaterialRefIds?: readonly string[]
  readonly nameInputRef: { current: HTMLInputElement | null }
  readonly intake: ProductIntakePanelProps
  readonly onFieldChange: (field: 'name' | 'price' | 'specs' | 'certificates' | 'intro', value: string) => void
  readonly onToggleMaterial: (id: string) => void
  readonly onClose: () => void
}) {
  const {
    form, verifiedRel, hostMaterials, missingMaterialRefIds = [], nameInputRef, intake,
    onFieldChange, onToggleMaterial, onClose,
  } = props
  return (
    <Dialog
      open={true}
      title={`补充资料：${form.name.trim() || '产品'}`}
      onClose={onClose}
      closeLabel="关闭补充资料"
    >
      <p className="ph-hint">
        产品资料是三阶段分析的事实来源；未填写的字段保持空白，由 AI 如实标注「当前资料未提供」。保存后回到成果卡继续三步分析。
      </p>
      <Input
        ref={nameInputRef}
        label={<>产品名称 <span aria-hidden="true">*</span></>}
        required
        hint={`必填 · ${form.name.length}/${PRODUCT_LIMITS.name}`}
        type="text"
        value={form.name}
        maxLength={PRODUCT_LIMITS.name}
        placeholder={PRODUCT_NAME_PLACEHOLDER}
        onChange={(event) => onFieldChange('name', event.currentTarget.value)}
      />
      <TextArea
        label="产品介绍（可选，可直接手改）"
        hint={`${(form.intro ?? '').length}/${PRODUCT_INTRO_LIMIT} · 只写已知事实；手改只改本字段，不覆盖规格与依据。`}
        rows={3}
        value={form.intro ?? ''}
        maxLength={PRODUCT_INTRO_LIMIT}
        spellCheck={false}
        placeholder="例如：一款 330 mL 罐装青柚风味饮品。"
        data-product-intro=""
        onChange={(event) => onFieldChange('intro', event.currentTarget.value)}
      />
      <ProductIntakePanel {...intake} />
      <Input
        label="价格口径"
        hint={`${form.price.length}/${PRODUCT_LIMITS.price}`}
        type="text"
        value={form.price}
        maxLength={PRODUCT_LIMITS.price}
        placeholder={PRODUCT_PRICE_PLACEHOLDER}
        onChange={(event) => onFieldChange('price', event.currentTarget.value)}
      />
      <TextArea
        label="规格参数"
        hint={`${form.specs.length}/${PRODUCT_LIMITS.specs} · 材质、容量、重量、颜色等客观事实`}
        rows={3}
        value={form.specs}
        maxLength={PRODUCT_LIMITS.specs}
        placeholder={PRODUCT_SPECS_PLACEHOLDER}
        onChange={(event) => onFieldChange('specs', event.currentTarget.value)}
      />
      <Input
        label="证书 / 资质"
        hint={`可选 · ${form.certificates.length}/${PRODUCT_LIMITS.certificates}`}
        type="text"
        value={form.certificates}
        maxLength={PRODUCT_LIMITS.certificates}
        placeholder={PRODUCT_CERTIFICATES_PLACEHOLDER}
        onChange={(event) => onFieldChange('certificates', event.currentTarget.value)}
      />
      <Input
        label="知识库母文档引用（已验证）"
        hint="仅显示保存并回读验证成功后的原路径；未保存到知识库时保持空白。"
        type="text"
        value={verifiedRel}
        readOnly
        aria-readonly="true"
        placeholder="尚未保存到知识库；保存成功后显示已验证引用路径"
      />
      {hostMaterials.length > 0 ? (
        <CheckboxGroup
          label="引用素材（草稿引用）"
          hint="只记录草稿引用 ID，不读取、不注入资料，也不写入知识库。"
          layout="wrap"
          value={form.materialRefIds}
          options={hostMaterials.map((ref) => ({
            value: ref.id,
            label: <>{ref.label}{ref.version ? `（${ref.version}）` : ''}</>,
          }))}
          onChange={(next) => {
            next.filter((value) => !form.materialRefIds.includes(value)).forEach(onToggleMaterial)
            form.materialRefIds.filter((value) => !next.includes(value)).forEach(onToggleMaterial)
          }}
        />
      ) : null}
      {missingMaterialRefIds.length > 0 ? (
        <div className="ph-gate ph-gate--warn" role="alert" data-product-missing-refs={missingMaterialRefIds.length}>
          <span>
            草稿引用了 {missingMaterialRefIds.length} 项当前空间不可用的资料：{missingMaterialRefIds.join('、')}。
            请移除或重新选择；未移除前 AI 执行与带入对话会被阻止。
          </span>
          {missingMaterialRefIds.map((id) => (
            <Button
              key={id}
              variant="secondary"
              size="sm"
              onClick={() => onToggleMaterial(id)}
              data-product-remove-missing-ref={id}
            >
              移除 {id}
            </Button>
          ))}
        </div>
      ) : null}
      <div className="ph-stageActions ph-dialogActions">
        <Button
          variant="primary"
          onClick={onClose}
          data-product-supplement-done=""
        >
          完成
        </Button>
      </div>
    </Dialog>
  )
}
