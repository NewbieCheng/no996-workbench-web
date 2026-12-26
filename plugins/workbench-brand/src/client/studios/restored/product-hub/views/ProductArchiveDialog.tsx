/**
 * 产品档案知识库归档确认弹窗：创建/更新两态、回执字段与原文预览。
 * 受控视图；确认与取消由页面注入。
 */
import { Button, Dialog, Input } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  PRODUCT_ARCHIVE_DIR_PLACEHOLDER,
  PRODUCT_ARCHIVE_NAME_PLACEHOLDER,
} from '../examples.ts'
import type { ProductArtifactKey, VerifiedKnowledgeDoc } from '../types.ts'

export function ProductArchiveDialog(props: {
  readonly archiveTarget: 'legacy' | ProductArtifactKey
  readonly archiveMode: 'create' | 'update'
  readonly activeArchiveDoc: VerifiedKnowledgeDoc | null
  readonly activeArchiveContent: string
  readonly activeArtifactTitle: string
  readonly archiveDir: string
  readonly archiveName: string
  readonly previewFrozenAt?: number
  readonly knowledgeError: string
  readonly archiveBusy: boolean
  readonly onDirChange: (value: string) => void
  readonly onNameChange: (value: string) => void
  readonly onCancel: () => void
  readonly onConfirm: () => void
}) {
  const {
    archiveTarget, archiveMode, activeArchiveDoc, activeArchiveContent, activeArtifactTitle,
    archiveDir, archiveName, previewFrozenAt, knowledgeError, archiveBusy, onDirChange, onNameChange,
    onCancel, onConfirm,
  } = props
  return (
    <Dialog
      open={true}
      title={archiveTarget === 'legacy'
        ? (archiveMode === 'update' ? '更新知识库原件确认' : '归档入库确认')
        : `独立档案归档确认：${activeArtifactTitle}`}
      onClose={onCancel}
      closeLabel="关闭知识库保存对话框"
    >
      {archiveMode === 'update' && activeArchiveDoc ? (
        <div className="ph-dialogText">
          <p>将使用已保存的已验证回执更新同一原件，不会静默覆盖：</p>
          <p>位置：<code>{activeArchiveDoc.rel}</code></p>
          <p>
            expectedHash：<code title={activeArchiveDoc.hash}>{activeArchiveDoc.hash.slice(0, 16)}…</code>
            {' '}· 修订 {activeArchiveDoc.revision} · 知识库 {activeArchiveDoc.libraryId}
          </p>
          <p>若原件已被外部修改，服务会返回 HASH_CONFLICT 并保留当前表单。</p>
        </div>
      ) : (
        <>
          <Input
            label="目标目录（相对当前空间知识库）"
            hint="推荐：02-项目资料；可改成你确认的目标目录。"
            type="text"
            data-knowledge-dir=""
            aria-label="知识库目标目录"
            value={archiveDir}
            placeholder={PRODUCT_ARCHIVE_DIR_PLACEHOLDER}
            onChange={(event) => onDirChange(event.currentTarget.value)}
          />
          <Input
            label="文件名"
            type="text"
            data-knowledge-name=""
            aria-label="知识库文件名"
            value={archiveName}
            placeholder={PRODUCT_ARCHIVE_NAME_PLACEHOLDER}
            onChange={(event) => onNameChange(event.currentTarget.value)}
          />
        </>
      )}
      <div>
        <div className="ph-dialogLabel">内容预览</div>
        {previewFrozenAt ? (
          <p className="ph-hint" data-product-archive-preview-frozen="">
            预览已冻结（{new Date(previewFrozenAt).toLocaleString('zh-CN', { hour12: false })}）；确认时若草稿、来源引用或归档回执已变化，会阻止写入并要求重新预览。
          </p>
        ) : null}
        <pre
          className="ph-dialogPreview"
          data-knowledge-preview=""
          style={{ maxHeight: 200, overflow: 'auto', margin: 0, whiteSpace: 'pre-wrap' }}
        >
          {activeArchiveContent}
        </pre>
      </div>
      <p className="ph-hint">
        {archiveTarget === 'legacy'
          ? '确认后才会调用当前空间知识库写入并回读验证；不调用模型，不自动写入 MyBrain 或长期记忆。'
          : '这是本产品三份独立档案中的一份；确认后只写入/回读验证该档案自己的文件，不合并其他两份，不调用模型。'}
      </p>
      {knowledgeError ? (
        <p role="alert" data-knowledge-error="" className="ph-dialogError">
          {knowledgeError}
        </p>
      ) : null}
      <div className="ph-stageActions ph-dialogActions">
        <Button
          variant="secondary"
          data-knowledge-cancel=""
          disabled={archiveBusy}
          onClick={onCancel}
        >
          取消
        </Button>
        <Button
          variant="primary"
          data-knowledge-confirm=""
          disabled={archiveBusy}
          onClick={onConfirm}
        >
          {archiveBusy
            ? '正在归档写入…'
            : archiveMode === 'update'
              ? '确认更新入库'
              : '确认归档入库'}
        </Button>
      </div>
    </Dialog>
  )
}
