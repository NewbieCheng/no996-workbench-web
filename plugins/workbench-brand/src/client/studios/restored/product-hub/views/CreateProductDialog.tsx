/**
 * 新建产品弹窗：粘贴介绍或添加资料，交给页面创建草稿/进入阶段分析。
 */
import { StudioCloseButton } from '../../shared/studio-ui.tsx'
import { StudioModalOverlay } from '../../shared/StudioToast.tsx'
import { Button, Input, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { PRODUCT_CREATE_PLACEHOLDER } from '../examples.ts'

export function CreateProductDialog(props: {
  readonly createText: string
  readonly createAttachments: readonly string[]
  readonly maxLength: number
  readonly createFileRef: { current: HTMLInputElement | null }
  readonly onTextChange: (value: string) => void
  readonly onFilesSelected: (files: FileList | null) => void
  readonly onCreateDraft: () => void
  readonly onStartAnalysis: () => void
  readonly onClose: () => void
}) {
  const {
    createText, createAttachments, maxLength, createFileRef, onTextChange, onFilesSelected,
    onCreateDraft, onStartAnalysis, onClose,
  } = props
  return (
    <StudioModalOverlay
      label="新建产品"
      dataAttr={{ 'data-product-create-dialog': '' }}
      onClose={onClose}
    >
      <div className="ph-dialogHead">
        <h3 className="ph-dialogTitle">新建产品</h3>
        <StudioCloseButton onClick={onClose} label="关闭新建产品" />
      </div>
      <p className="ph-hint">
        像给新同事介绍产品一样，说说产品名称、给谁用、有什么特点。也可以直接粘贴产品介绍。
      </p>
      <TextArea
        id="product-create-text"
        className="ph-plainTextarea"
        containerClassName="ph-plainField"
        textareaClassName="rv-textarea"
        rows={7}
        value={createText}
        maxLength={maxLength}
        aria-label="产品介绍"
        placeholder={PRODUCT_CREATE_PLACEHOLDER}
        onChange={(event) => onTextChange(event.currentTarget.value.slice(0, maxLength))}
      />
      <div className="ph-stageActions">
        <Button
          variant="outline"
          className="rv-btn"
          onClick={() => createFileRef.current?.click()}
          data-product-create-upload=""
        >
          添加资料
        </Button>
        <Input
          ref={createFileRef}
          type="file"
          hidden
          multiple
          accept=".md,.txt,.pdf,.docx,.pptx,.xlsx,image/*"
          aria-label="添加资料文件"
          containerClassName="ph-fileInputHidden"
          onChange={(event) => {
            onFilesSelected(event.currentTarget.files)
            event.currentTarget.value = ''
          }}
        />
      </div>
      {createAttachments.length > 0 ? (
        <p className="ph-hint">
          以下附件将随分析任务另附，尚未读取正文：{createAttachments.join('、')}
        </p>
      ) : null}
      <p className="ph-hint">
        已内置三步课程提示词。TXT、MD 读取正文，其他附件需随任务另附。资料仅保存在当前空间草稿，不会自动上传。
      </p>
      <div className="ph-stageActions ph-dialogActions">
        <Button
          variant="outline"
          className="rv-btn"
          onClick={onCreateDraft}
          data-product-create-draft=""
        >
          暂存草稿
        </Button>
        <Button
          variant="primary"
          className="rv-primaryBtn"
          onClick={onStartAnalysis}
          data-product-create-analyze=""
        >
          开始三步分析
        </Button>
      </div>
    </StudioModalOverlay>
  )
}
