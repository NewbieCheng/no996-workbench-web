/**
 * 模板副本的本地 Markdown 草稿编辑区（受控）。
 */
import { Wand2 } from 'lucide-react'
import type { PersonaDocumentDraft } from '../types.ts'
import type { PersonaTargetHandler } from '../target-draft.ts'
import { usePersonaTextTarget } from '../hooks/usePersonaTextTarget.ts'
import { Button, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'

export function PersonaDocumentDraftEditor(props: {
  readonly documentDraft: PersonaDocumentDraft
  readonly archiveBusy: boolean
  readonly onNewDraft: () => void
  readonly onOpenArchive: () => void
  readonly onContentChange: (value: string) => void
  readonly targetDisabled?: boolean
  /** Another persona handoff is in flight; keep draft editing available. */
  readonly targetBusy?: boolean
  /** Optional: carry a selected excerpt (or the whole draft) to the native chat. */
  readonly onTarget?: PersonaTargetHandler
}) {
  const {
    documentDraft, archiveBusy, onNewDraft, onOpenArchive, onContentChange,
    targetDisabled = false, targetBusy = false, onTarget,
  } = props
  const target = usePersonaTextTarget({
    kind: 'templateDraft',
    value: documentDraft.content,
    disabled: targetDisabled || archiveBusy,
    onTarget,
  })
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
          {onTarget ? (
            <Button
              variant="secondary"
              size="sm"
              data-persona-target-pick="templateDraft"
              aria-label="指哪改：角色草稿 Markdown"
              disabled={targetDisabled || targetBusy || archiveBusy || target.targeting || !documentDraft.content.trim()}
              title="先选中文档中的一小段，或在未选中时带入整篇；只带位置与节选，不改知识库模板、不自动归档或发送"
              icon={<Wand2 size={12} aria-hidden="true" />}
              onMouseDown={target.rememberSelection}
              onClick={() => void target.handleTarget()}
            >
              {target.targeting ? '正在带入…' : '指哪改'}
            </Button>
          ) : null}
          <Button variant="secondary" size="sm" onClick={onNewDraft}>
            新建空白草稿
          </Button>
          <Button
            variant="primary"
            size="sm"
            data-persona-document-archive=""
            onClick={onOpenArchive}
            disabled={archiveBusy}
          >
            归档为正式角色…
          </Button>
        </div>
      </header>
      <TextArea
        ref={target.inputRef}
        rows={18}
        aria-label="角色草稿 Markdown"
        data-persona-document-input=""
        value={documentDraft.content}
        spellCheck={false}
        onChange={(event) => onContentChange(event.target.value)}
        onMouseUp={target.rememberSelection}
        onKeyUp={target.rememberSelection}
        onSelect={target.rememberSelection}
      />
      {onTarget && target.targetNote ? (
        <p className="persona-document-draft__hint" role="status" data-persona-target-note="templateDraft">
          {target.targetNote}
        </p>
      ) : null}
      <p className="persona-document-draft__hint">
        可直接编辑这份 Markdown 副本；归档时会在文件头写入 <code>kind: persona</code> 标记、保存到知识库并回读校验哈希与修订。
        原模板保持 <code>kind: persona-template</code> 不变。
      </p>
    </section>
  )
}
