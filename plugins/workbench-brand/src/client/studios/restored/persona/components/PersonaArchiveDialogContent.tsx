import { StudioActionBar, StudioCloseButton, StudioFormField } from '../../shared/studio-ui.tsx'
import { Button, Input } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { VerifiedKnowledgeDoc } from '../types.ts'

export function PersonaArchiveDialogContent({
  uid,
  archiveMode,
  knowledgeDoc,
  archiveDir,
  archiveName,
  archiveContent,
  knowledgeError,
  archiveBusy,
  onDirChange,
  onNameChange,
  onCancel,
  onConfirm,
}: {
  readonly uid: string
  readonly archiveMode: 'create' | 'update'
  readonly knowledgeDoc: VerifiedKnowledgeDoc | null
  readonly archiveDir: string
  readonly archiveName: string
  readonly archiveContent: string
  readonly knowledgeError: string
  readonly archiveBusy: boolean
  readonly onDirChange: (value: string) => void
  readonly onNameChange: (value: string) => void
  readonly onCancel: () => void
  readonly onConfirm: () => void
}) {
  return (
    <>
      <div className="persona-dialog-head">
        <h3 className="persona-dialog-title">
          {archiveMode === 'update' ? '更新知识库原件' : '保存到知识库'}
        </h3>
        <StudioCloseButton onClick={onCancel} label="关闭知识库归档对话框" />
      </div>
      {archiveMode === 'update' && knowledgeDoc ? (
        <div className="persona-dialog-copy">
          <p>将使用已保存的已验证回执更新同一原件，不会静默覆盖：</p>
          <p>位置：<code>{knowledgeDoc.rel}</code></p>
          <p>
            expectedHash：<code title={knowledgeDoc.hash}>{knowledgeDoc.hash.slice(0, 16)}…</code>
            {' '}· 修订 {knowledgeDoc.revision} · 知识库 {knowledgeDoc.libraryId}
          </p>
          <p>
            若原件已被外部修改，服务会返回 HASH_CONFLICT 并保留当前表单。
          </p>
        </div>
      ) : (
        <>
          <StudioFormField
            label="目标目录（相对当前空间知识库）"
            hint="推荐：01-关于我/01-个人档案；可改成你确认的目标目录。"
          >
            <Input
              id={`${uid}-knowledge-dir`}
              className="persona-plain-input"
              containerClassName="persona-plain-field"
              inputClassName="persona-input"
              type="text"
              data-knowledge-dir
              aria-label="知识库目标目录"
              value={archiveDir}
              placeholder="01-关于我/01-个人档案"
              onChange={(event) => onDirChange(event.currentTarget.value)}
            />
          </StudioFormField>
          <StudioFormField label="文件名">
            <Input
              id={`${uid}-knowledge-name`}
              className="persona-plain-input"
              containerClassName="persona-plain-field"
              inputClassName="persona-input"
              type="text"
              data-knowledge-name
              aria-label="知识库文件名"
              value={archiveName}
              placeholder="人设账号卡草稿.md"
              onChange={(event) => onNameChange(event.currentTarget.value)}
            />
          </StudioFormField>
        </>
      )}
      <div className="persona-dialog-block">
        <div className="persona-dialog-block__title">内容预览</div>
        <pre data-knowledge-preview className="persona-dialog-preview">
          {archiveContent}
        </pre>
      </div>
      <p className="persona-dialog-note">
        确认后才会调用当前空间知识库写入并回读验证；不调用模型，不自动写入 MyBrain 或长期记忆。
      </p>
      {knowledgeError ? (
        <p role="alert" data-knowledge-error className="persona-dialog-error">
          {knowledgeError}
        </p>
      ) : null}
      <StudioActionBar className="persona-dialog-actions">
        <Button
          variant="outline"
          size="sm"
          className="persona-btn persona-btn--outline persona-btn--sm"
          data-knowledge-cancel
          disabled={archiveBusy}
          onClick={onCancel}
        >
          取消
        </Button>
        <Button
          variant="primary"
          size="sm"
          className="persona-btn persona-btn--primary persona-btn--sm"
          data-knowledge-confirm
          disabled={archiveBusy}
          onClick={onConfirm}
        >
          {archiveBusy
            ? '正在保存到知识库…'
            : archiveMode === 'update'
              ? '确认更新知识库原件'
              : '确认保存到知识库'}
        </Button>
      </StudioActionBar>
    </>
  )
}
