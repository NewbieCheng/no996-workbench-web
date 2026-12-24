/** Controlled create/edit SideSheet. Saving still goes through saveEditor ->
 * MyBrain POST /brain/document/save with optimistic concurrency. */
import { Banner, Button, Input, Select, SideSheet, TextArea } from '../../../../../shared/workbench-ui/client/ui'
import type { UiMode } from '../../../../../shared/workbench-ui/client/ui-mode'
import type { EditorState } from './types'

export interface MemoryEditorSheetProps {
  editor: EditorState | null
  setEditor: (next: EditorState | null) => void
  editorError: string | null
  setEditorError: (next: string | null) => void
  saving: boolean
  saveEditor: () => Promise<void> | void
  templates: any[]
  uiMode: UiMode
  templateName: (key: string) => string
}

export function MemoryEditorSheet({ editor, setEditor, editorError, setEditorError, saving, saveEditor, templates, uiMode, templateName }: MemoryEditorSheetProps) {
  if (!editor) return null
  return (
        <SideSheet
          open
          onClose={() => {
            if (saving) return
            setEditor(null)
            setEditorError(null)
          }}
          title={editor.mode === 'create' ? '新建记忆' : '编辑记忆'}
          width={520}
          data={{ 'data-nwm-sheet': 'editor' }}
          footer={
            <>
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  if (saving) return
                  setEditor(null)
                  setEditorError(null)
                }}
                disabled={saving}
              >
                取消
              </Button>
              <Button
                variant="primary"
                size="md"
                data-nwm-action="save-document"
                onClick={() => void saveEditor()}
                loading={saving}
              >
                {saving ? '保存中…' : editor.mode === 'create' ? '保存记忆' : '保存新版本'}
              </Button>
            </>
          }
        >
          {editorError ? (
            <Banner tone="error" role="alert" data-nwm-editor-error="">
              {editorError}
            </Banner>
          ) : null}
          <div className="wb-form nwm-sheet-form">
            {editor.mode === 'create' ? (
              <Select
                variant="field"
                label="分类"
                value={editor.type}
                onChange={(value) => setEditor({ ...editor, type: value })}
                ariaLabel="分类"
                triggerData={{ 'data-nwm-field': 'category' }}
                options={(templates.length > 0 ? templates : [{ key: 'blank', name: '空白' }]).map((tpl: any) => ({
                  value: tpl.key,
                  label: tpl.name,
                }))}
              />
            ) : (
              <Input label="分类" value={templateName(editor.type)} readOnly aria-readonly="true" />
            )}
            <Input
              label="标题 *"
              data-nwm-field="title"
              value={editor.title}
              maxLength={200}
              placeholder="一句话说明这条记忆"
              onChange={(event) => setEditor({ ...editor, title: event.target.value })}
            />
            <TextArea
              label="正文"
              data-nwm-field="body"
              rows={7}
              value={editor.body}
              placeholder="记忆内容；请只写入本人确认的事实、偏好或经验。"
              onChange={(event) => setEditor({ ...editor, body: event.target.value })}
            />
            <div className="wb-form-row">
              <Select
                variant="field"
                label="作用域"
                value={editor.scope}
                onChange={(value) => setEditor({ ...editor, scope: value as EditorState['scope'] })}
                ariaLabel="作用域"
                triggerData={{ 'data-nwm-field': 'scope' }}
                options={[
                  { value: 'personal', label: '个人' },
                  { value: 'workspace', label: '工作区' },
                  { value: 'project', label: '项目' },
                ]}
              />
              <Select
                variant="field"
                label="隐私级别"
                value={editor.privacy}
                onChange={(value) => setEditor({ ...editor, privacy: value as EditorState['privacy'] })}
                ariaLabel="隐私级别"
                triggerData={{ 'data-nwm-field': 'privacy' }}
                options={[
                  { value: 'private', label: '私密（不参与召回）' },
                  { value: 'internal', label: '工作台内部' },
                  { value: 'public', label: '可引用外发' },
                ]}
              />
            </div>
            <Input
              label={`项目 ID${editor.scope === 'project' ? ' *' : '（仅项目范围可填）'}`}
              data-nwm-field="projectId"
              value={editor.projectId}
              disabled={editor.scope !== 'project'}
              placeholder="例如 project_xxx"
              onChange={(event) => setEditor({ ...editor, projectId: event.target.value })}
            />
            <Input
              label="标签（逗号分隔）"
              data-nwm-field="tags"
              value={editor.tags}
              placeholder="例如 写作偏好, 朋友圈"
              onChange={(event) => setEditor({ ...editor, tags: event.target.value })}
            />
            <Input
              label="修订说明"
              data-nwm-field="revisionNote"
              value={editor.revisionNote}
              maxLength={1000}
              placeholder={editor.mode === 'create' ? '可选' : '可选：这次修改了什么'}
              onChange={(event) => setEditor({ ...editor, revisionNote: event.target.value })}
            />
            {uiMode === 'developer' ? (
              <p className="nwm-muted nwm-form-note">
                {editor.mode === 'edit'
                  ? `基于 V${editor.expectedRevision} 乐观并发保存；冲突会被原有服务拒绝。`
                  : '通过 POST /brain/document/save 写入唯一正式库。'}
              </p>
            ) : null}
          </div>
        </SideSheet>
  )
}
