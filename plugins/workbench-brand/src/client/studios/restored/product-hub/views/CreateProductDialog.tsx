/**
 * 新建产品弹窗：粘贴介绍或添加资料，交给页面创建草稿/进入阶段分析。
 */
import { Button, Dialog, Input, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { PRODUCT_CREATE_PLACEHOLDER } from '../examples.ts'

export function CreateProductDialog(props: {
  readonly createText: string
  readonly createAttachments: readonly string[]
  readonly newDraftHasExistingContent?: boolean
  readonly maxLength: number
  readonly createFileRef: { current: HTMLInputElement | null }
  readonly onTextChange: (value: string) => void
  readonly onFilesSelected: (files: FileList | null) => void
  readonly onCreateDraft: () => void
  readonly onStartAnalysis: () => void
  readonly onClose: () => void
}) {
  const {
    createText, createAttachments, newDraftHasExistingContent = false, maxLength, createFileRef, onTextChange, onFilesSelected,
    onCreateDraft, onStartAnalysis, onClose,
  } = props
  return (
    <Dialog
      open={true}
      title="新建产品"
      onClose={onClose}
      closeLabel="关闭新建产品"
    >
      <p className="ph-hint">
        像给新同事介绍产品一样，说说产品名称、给谁用、有什么特点。也可以直接粘贴产品介绍。
      </p>
      {newDraftHasExistingContent ? (
        <p className="ph-hint" role="note" data-product-new-draft-reuse="">
          本地新建槽位已有草稿内容：确认后会重置并复用这 1 份新建草稿；其他产品的草稿只在本次页面会话保留，刷新后仅恢复 1 份本地单稿。
        </p>
      ) : null}
      <TextArea
        id="product-create-text"
        rows={7}
        value={createText}
        maxLength={maxLength}
        aria-label="产品介绍"
        placeholder={PRODUCT_CREATE_PLACEHOLDER}
        onChange={(event) => onTextChange(event.currentTarget.value.slice(0, maxLength))}
      />
      <div className="ph-stageActions">
        <Button
          variant="secondary"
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
          accept=".md,.txt,text/plain,text/markdown"
          aria-label="添加资料文件"
          containerClassName="ph-fileInputHidden"
          onChange={(event) => {
            onFilesSelected(event.currentTarget.files)
            event.currentTarget.value = ''
          }}
        />
      </div>
      {createAttachments.length > 0 ? (
        <p className="ph-hint" role="status" data-product-create-rejected="">
          以下文件未读取正文，也未附加到任何任务：{createAttachments.join('、')}。当前仅支持 TXT/MD 文本；PDF、DOCX、XLSX、CSV 与图片暂未支持解析。
        </p>
      ) : null}
      <p className="ph-hint">
        仅 TXT/MD 附件会读取正文并填入上方文本；其他格式不会读取或发送。本地只保留 1 份可恢复草稿，不会自动上传，也不会自动创建知识库产品记录；结构化 JSON 请在列表点「结构化导入 JSON…」逐行预览确认。
      </p>
      <div className="ph-stageActions ph-dialogActions">
        <Button
          variant="secondary"
          onClick={onCreateDraft}
          data-product-create-draft=""
        >
          暂存草稿
        </Button>
        <Button
          variant="primary"
          onClick={onStartAnalysis}
          data-product-create-analyze=""
        >
          开始三步分析
        </Button>
      </div>
    </Dialog>
  )
}
