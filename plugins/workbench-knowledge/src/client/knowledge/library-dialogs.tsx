/** Controlled new-document / new-folder dialogs for the library tab. */
import { IconPlusOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { Button, Dialog, Input, Select } from '../../../../../shared/workbench-ui/client/ui'
import { buildDirOptions } from './model'

export interface NewDocDialogProps {
  showNewDoc: boolean
  readOnly: boolean
  busy: boolean
  setShowNewDoc: (value: boolean) => void
  createDoc: () => Promise<void> | void
  newDocDir: string
  setNewDocDir: (value: string) => void
  newDocName: string
  setNewDocName: (value: string) => void
  newDocDirOptions: any[]
}

export function NewDocDialog(props: NewDocDialogProps) {
  const { showNewDoc, readOnly, busy, setShowNewDoc, createDoc, newDocDir, setNewDocDir, newDocName, setNewDocName, newDocDirOptions } = props
  return (
      <Dialog
        open={showNewDoc && !readOnly}
        onClose={() => { if (!busy) setShowNewDoc(false) }}
        title="新建文档"
        description="在知识库内新建一份 Markdown 文档，创建后立即打开。"
        size="md"
        footer={(
          <>
            <Button variant="secondary" onClick={() => setShowNewDoc(false)} disabled={busy} data-nkb-new-doc-cancel="">取消</Button>
            <Button
              variant="primary"
              onClick={() => void createDoc()}
              disabled={busy || !newDocName.trim()}
              loading={busy}
              icon={<IconPlusOutlineRegular size={15} />}
              data-nkb-new-doc-create=""
            >创建并打开</Button>
          </>
        )}
      >
        <div className="wb-form wb-form--wide" data-nkb-new-doc="">
          <Select
            variant="field"
            label="位置"
            ariaLabel="新文档位置"
            value={newDocDir}
            onChange={setNewDocDir}
            options={newDocDirOptions}
            triggerData={{ 'data-nkb-new-doc-dir': '' }}
            disabled={busy}
          />
          <Input
            label="文件名"
            placeholder="文件名，例如 部署决策.md"
            aria-label="新文档文件名"
            data-nkb-new-doc-name=""
            value={newDocName}
            onChange={(e) => setNewDocName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void createDoc() } }}
            disabled={busy}
            autoComplete="off"
            spellCheck={false}
          />
        </div>
      </Dialog>
  )
}

export interface NewFolderDialogProps {
  showNewFolder: boolean
  readOnly: boolean
  busy: boolean
  allDirs: any[]
  setShowNewFolder: (value: boolean) => void
  newFolderParent: string
  setNewFolderParent: (value: string) => void
  newFolderName: string
  setNewFolderName: (value: string) => void
  createFolder: () => Promise<void> | void
}

export function NewFolderDialog(props: NewFolderDialogProps) {
  const { showNewFolder, readOnly, busy, allDirs, setShowNewFolder, newFolderParent, setNewFolderParent, newFolderName, setNewFolderName, createFolder } = props
  return (
      <Dialog
        open={showNewFolder && !readOnly}
        onClose={() => { if (!busy) setShowNewFolder(false) }}
        title="新建文件夹"
        description="在当前知识库内新建一个空文件夹，随后可在「新建文档」或「移动文档」中选择它。"
        size="md"
        footer={(
          <>
            <Button variant="secondary" onClick={() => setShowNewFolder(false)} disabled={busy} data-nkb-new-folder-cancel="">取消</Button>
            <Button
              variant="primary"
              onClick={() => void createFolder()}
              disabled={busy || !newFolderName.trim()}
              loading={busy}
              icon={<IconPlusOutlineRegular size={15} />}
              data-nkb-new-folder-create=""
            >创建文件夹</Button>
          </>
        )}
      >
        <div className="wb-form wb-form--wide" data-nkb-new-folder="">
          <Select
            variant="field"
            label="所在位置"
            ariaLabel="新文件夹所在位置"
            value={newFolderParent}
            onChange={setNewFolderParent}
            options={buildDirOptions(allDirs, newFolderParent)}
            triggerData={{ 'data-nkb-new-folder-parent': '' }}
            disabled={busy}
          />
          <Input
            label="文件夹名称"
            placeholder="文件夹名称，例如 人设模板"
            aria-label="新文件夹名称"
            data-nkb-new-folder-name=""
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void createFolder() } }}
            disabled={busy}
            autoComplete="off"
            spellCheck={false}
          />
        </div>
      </Dialog>
  )
}
