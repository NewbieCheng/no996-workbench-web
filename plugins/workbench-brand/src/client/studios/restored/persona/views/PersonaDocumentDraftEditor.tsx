/**
 * 模板副本的本地 Markdown 草稿编辑区（受控）。
 */
import type { PersonaDocumentDraft } from '../types.ts'
import { Button, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'

export function PersonaDocumentDraftEditor(props: {
  readonly documentDraft: PersonaDocumentDraft
  readonly archiveBusy: boolean
  readonly onNewDraft: () => void
  readonly onOpenArchive: () => void
  readonly onContentChange: (value: string) => void
}) {
  const { documentDraft, archiveBusy, onNewDraft, onOpenArchive, onContentChange } = props
  return (
    <section className="persona-document-draft" data-persona-document-draft="" data-persona-document-source={documentDraft.sourceRel}>
      <header className="persona-document-draft__head">
        <div>
          <h2>角色草稿（模板副本）</h2>
          <p>
            来源模板：{documentDraft.sourceTitle || documentDraft.sourceRel}（{documentDraft.sourceRel}）。
            这是独立的本地副本，修改不会改动知识库模板；归档并回读成功前不会成为正式角色。
          </p>
        </div>
        <div className="persona-document-draft__actions">
          <Button variant="ghost" size="sm" className="persona-btn persona-btn--ghost persona-btn--sm" onClick={onNewDraft}>
            新建空白草稿
          </Button>
          <Button
            variant="primary"
            size="sm"
            className="persona-btn persona-btn--primary persona-btn--sm"
            data-persona-document-archive=""
            onClick={onOpenArchive}
            disabled={archiveBusy}
          >
            归档为正式角色…
          </Button>
        </div>
      </header>
      <TextArea
        className="persona-plain-textarea"
        containerClassName="persona-plain-field"
        textareaClassName="persona-document-draft__input"
        aria-label="角色草稿 Markdown"
        data-persona-document-input=""
        value={documentDraft.content}
        spellCheck={false}
        onChange={(event) => onContentChange(event.target.value)}
      />
      <p className="persona-document-draft__hint">
        可直接编辑这份 Markdown 副本；归档时会在文件头写入 <code>kind: persona</code> 标记、保存到知识库并回读校验哈希与修订。
        原模板保持 <code>kind: persona-template</code> 不变。
      </p>
    </section>
  )
}
