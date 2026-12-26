/**
 * 产品资料摘录弹窗（只读展示当前事实来源与已验证原件）。
 */
import { Button, Dialog } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { StudioReference } from '../../../types.ts'
import { buildProductFactsText, hasLegacyArchiveEvidence, normalizeProductForm } from '../model.ts'
import type { ProductHubForm, VerifiedKnowledgeDoc } from '../types.ts'

export function ProductSourceDialog(props: {
  readonly selectedProductRef: StudioReference | null
  readonly materialSourceText: string
  readonly knowledgeDoc: VerifiedKnowledgeDoc | null
  readonly knowledgeMessage: string
  readonly missingMaterialRefIds?: readonly string[]
  readonly form: ProductHubForm
  readonly onClose: () => void
  readonly onArchiveCreate: () => void
}) {
  const {
    selectedProductRef, materialSourceText, knowledgeDoc, knowledgeMessage,
    missingMaterialRefIds = [], form, onClose, onArchiveCreate,
  } = props
  const canArchiveLegacy = hasLegacyArchiveEvidence(form)
  const normalized = normalizeProductForm(form)
  return (
    <Dialog
      open={true}
      title="产品资料摘录"
      onClose={onClose}
      closeLabel="关闭资料摘录"
    >
      <div className="ph-sourceBody">
        <p>
          <span className="ph-sourceKey">产品档案</span>
          {selectedProductRef
            ? `${selectedProductRef.label} · ID ${selectedProductRef.id}${selectedProductRef.version ? ` · 版本 ${selectedProductRef.version}` : ''}`
            : '尚未引用当前空间产品档案（本地新建草稿）'}
        </p>
        {selectedProductRef?.hint ? (
          <p><span className="ph-sourceKey">档案说明</span>{selectedProductRef.hint}</p>
        ) : null}
        <p><span className="ph-sourceKey">引用素材</span>{materialSourceText}</p>
        {missingMaterialRefIds.length > 0 ? (
          <p role="alert" data-product-missing-refs={missingMaterialRefIds.length}>
            <span className="ph-sourceKey">不可用引用</span>
            {missingMaterialRefIds.join('、')}（请先在「补充资料」移除或重新选择；未移除前 AI 执行与带入对话会被阻止）
          </p>
        ) : null}
        <p><span className="ph-sourceKey">产品介绍</span>{normalized.intro?.trim() || '未填写'}</p>
        <p>
          <span className="ph-sourceKey">知识库原件</span>
          {knowledgeDoc
            ? `已入库：${knowledgeDoc.rel}（修订 ${knowledgeDoc.revision}）`
            : '尚未归档入库'}
        </p>
        <p><span className="ph-sourceKey">原始资料</span>{form.intake?.text.trim() || buildProductFactsText(form) || '当前资料未提供'}</p>
      </div>
      {knowledgeMessage ? <p className="ph-hint">{knowledgeMessage}</p> : null}
      <div className="ph-stageActions ph-dialogActions">
        {canArchiveLegacy ? (
          <Button
            variant="secondary"
            onClick={onArchiveCreate}
            data-product-archive-open=""
          >
            归档整体资料到知识库…
          </Button>
        ) : (
          <span className="ph-hint" data-product-archive-unavailable="no-evidence">
            尚无产品资料证据，未提供整体归档入口；先手填事实或引用资料后再归档。
          </span>
        )}
        <Button
          variant="primary"
          onClick={onClose}
        >
          关闭
        </Button>
      </div>
    </Dialog>
  )
}
