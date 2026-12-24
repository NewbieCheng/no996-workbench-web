/**
 * 补充资料弹窗：产品事实字段、已验证知识库引用与素材引用，内嵌自由输入识别面板。
 * 受控视图；知识库/草稿写入由页面回调完成。
 */
import { StudioCloseButton, StudioFormField } from '../../shared/studio-ui.tsx'
import { StudioModalOverlay } from '../../shared/StudioToast.tsx'
import { Button, Checkbox, Input, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { PRODUCT_LIMITS } from '../../../pages/foundation-model.ts'
import type { StudioReference } from '../../../types.ts'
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
  readonly nameInputRef: { current: HTMLInputElement | null }
  readonly intake: ProductIntakePanelProps
  readonly onFieldChange: (field: 'name' | 'price' | 'specs' | 'certificates', value: string) => void
  readonly onToggleMaterial: (id: string) => void
  readonly onClose: () => void
}) {
  const {
    form, verifiedRel, hostMaterials, nameInputRef, intake, onFieldChange, onToggleMaterial, onClose,
  } = props
  return (
    <StudioModalOverlay
      label={`补充资料：${form.name.trim() || '产品'}`}
      dataAttr={{ 'data-product-supplement-dialog': '' }}
      onClose={onClose}
    >
      <div className="ph-dialogHead">
        <h3 className="ph-dialogTitle">补充资料</h3>
        <StudioCloseButton onClick={onClose} label="关闭补充资料" />
      </div>
      <p className="ph-hint">
        产品资料是三阶段分析的事实来源；未填写的字段保持空白，由 AI 如实标注「当前资料未提供」。保存后回到成果卡继续三步分析。
      </p>
      <StudioFormField
        label="产品名称"
        required
        hint={`必填 · ${form.name.length}/${PRODUCT_LIMITS.name}`}
      >
        <Input
          ref={nameInputRef}
          className="ph-plainInput"
          containerClassName="ph-plainField"
          inputClassName="rv-input"
          type="text"
          value={form.name}
          maxLength={PRODUCT_LIMITS.name}
          placeholder={PRODUCT_NAME_PLACEHOLDER}
          onChange={(event) => onFieldChange('name', event.currentTarget.value)}
        />
      </StudioFormField>
      <ProductIntakePanel {...intake} />
      <StudioFormField
        label="价格口径"
        hint={`${form.price.length}/${PRODUCT_LIMITS.price}`}
      >
        <Input
          className="ph-plainInput"
          containerClassName="ph-plainField"
          inputClassName="rv-input"
          type="text"
          value={form.price}
          maxLength={PRODUCT_LIMITS.price}
          placeholder={PRODUCT_PRICE_PLACEHOLDER}
          onChange={(event) => onFieldChange('price', event.currentTarget.value)}
        />
      </StudioFormField>
      <StudioFormField
        label="规格参数"
        hint={`${form.specs.length}/${PRODUCT_LIMITS.specs} · 材质、容量、重量、颜色等客观事实`}
      >
        <TextArea
          className="ph-plainTextarea"
          containerClassName="ph-plainField"
          textareaClassName="rv-textarea"
          rows={3}
          value={form.specs}
          maxLength={PRODUCT_LIMITS.specs}
          placeholder={PRODUCT_SPECS_PLACEHOLDER}
          onChange={(event) => onFieldChange('specs', event.currentTarget.value)}
        />
      </StudioFormField>
      <StudioFormField
        label="证书 / 资质"
        hint={`可选 · ${form.certificates.length}/${PRODUCT_LIMITS.certificates}`}
      >
        <Input
          className="ph-plainInput"
          containerClassName="ph-plainField"
          inputClassName="rv-input"
          type="text"
          value={form.certificates}
          maxLength={PRODUCT_LIMITS.certificates}
          placeholder={PRODUCT_CERTIFICATES_PLACEHOLDER}
          onChange={(event) => onFieldChange('certificates', event.currentTarget.value)}
        />
      </StudioFormField>
      <StudioFormField
        label="知识库母文档引用（已验证）"
        hint="仅显示保存并回读验证成功后的原路径；未保存到知识库时保持空白。"
      >
        <Input
          className="ph-plainInput"
          containerClassName="ph-plainField"
          inputClassName="rv-input"
          type="text"
          value={verifiedRel}
          readOnly
          aria-readonly="true"
          placeholder="尚未保存到知识库；保存成功后显示已验证引用路径"
        />
      </StudioFormField>
      {hostMaterials.length > 0 ? (
        <StudioFormField
          label="引用素材（草稿引用）"
          hint="只记录草稿引用 ID，不读取、不注入资料，也不写入知识库。"
        >
          <div className="rv-checkRow ph-materialRow" role="group" aria-label="引用素材（仅草稿引用）">
            {hostMaterials.map((ref) => {
              const checked = form.materialRefIds.includes(ref.id)
              return (
                <Checkbox
                  key={ref.id}
                  checked={checked}
                  onChange={() => onToggleMaterial(ref.id)}
                  className="rv-checkRow"
                  containerClassName="ph-plainCheckbox"
                  label={<>{ref.label}{ref.version ? `（${ref.version}）` : ''}</>}
                />
              )
            })}
          </div>
        </StudioFormField>
      ) : null}
      <div className="ph-stageActions ph-dialogActions">
        <Button
          variant="primary"
          className="rv-primaryBtn"
          onClick={onClose}
          data-product-supplement-done=""
        >
          完成
        </Button>
      </div>
    </StudioModalOverlay>
  )
}
