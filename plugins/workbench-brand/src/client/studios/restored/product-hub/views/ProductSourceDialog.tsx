/**
 * 产品资料摘录弹窗（只读展示当前事实来源与已验证原件）。
 */
import { StudioCloseButton } from '../../shared/studio-ui.tsx'
import { StudioModalOverlay } from '../../shared/StudioToast.tsx'
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { StudioReference } from '../../../types.ts'
import { buildProductFactsText } from '../model.ts'
import type { ProductHubForm, VerifiedKnowledgeDoc } from '../types.ts'

export function ProductSourceDialog(props: {
  readonly selectedProductRef: StudioReference | null
  readonly materialSourceText: string
  readonly knowledgeDoc: VerifiedKnowledgeDoc | null
  readonly knowledgeMessage: string
  readonly form: ProductHubForm
  readonly onClose: () => void
  readonly onArchiveCreate: () => void
}) {
  const {
    selectedProductRef, materialSourceText, knowledgeDoc, knowledgeMessage, form, onClose, onArchiveCreate,
  } = props
  return (
    <StudioModalOverlay
      label="产品资料摘录"
      dataAttr={{ 'data-product-source-dialog': '' }}
      onClose={onClose}
    >
      <div className="ph-dialogHead">
        <h3 className="ph-dialogTitle">产品资料</h3>
        <StudioCloseButton onClick={onClose} label="关闭资料摘录" />
      </div>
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
        <Button
          variant="outline"
          className="rv-btn"
          onClick={onArchiveCreate}
          data-product-archive-open=""
        >
          归档到知识库…
        </Button>
        <Button
          variant="primary"
          className="rv-primaryBtn"
          onClick={onClose}
        >
          关闭
        </Button>
      </div>
    </StudioModalOverlay>
  )
}
