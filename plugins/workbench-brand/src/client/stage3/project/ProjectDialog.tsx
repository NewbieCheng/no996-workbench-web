import { useEffect, useState } from 'react'
import { Banner, Button, Checkbox, Dialog, EmptyState, Input, Segmented } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  confirmProject,
  previewProject,
  relocateProject,
  renameProject,
  type ProjectPreviewView,
  type ProjectView,
} from './api.ts'
import { ProjectMaterialsPanel } from './ProjectMaterialsPanel.tsx'

export interface ProjectDialogProps {
  readonly open: boolean
  readonly projects: readonly ProjectView[]
  readonly project: ProjectView | null
  readonly pickDirectory?: () => Promise<string | null>
  readonly onClose: () => void
  readonly onAccepted: (project: ProjectView) => void
  readonly onReload: () => Promise<void>
}

type Mode = 'choose' | 'adopt-existing' | 'create-new' | 'manage'

function newRequestId(): string {
  try { return `project-${crypto.randomUUID()}` } catch { return `project-${Date.now()}-${Math.random().toString(36).slice(2)}` }
}

function displayError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

export function ProjectDialog({
  open, projects, project, pickDirectory, onClose, onAccepted, onReload,
}: ProjectDialogProps) {
  const [mode, setMode] = useState<Mode>('choose')
  const [name, setName] = useState('')
  const [directory, setDirectory] = useState('')
  const [inbox, setInbox] = useState(false)
  const [requestId, setRequestId] = useState('')
  const [preview, setPreview] = useState<ProjectPreviewView | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [rename, setRename] = useState('')

  useEffect(() => {
    if (!open) return
    setMode(project ? 'manage' : 'choose')
    setError('')
    setPreview(null)
    setBusy(false)
    setRename(project?.displayName ?? '')
    setName('')
    setDirectory('')
    setInbox(false)
    setRequestId(newRequestId())
  }, [open, project])

  const pick = async (target: 'directory' | 'parent') => {
    if (!pickDirectory) {
      setError('当前原生 Host 未提供目录选择器；可在原生工作区选择目录后再关联')
      return
    }
    setError('')
    try {
      const picked = await pickDirectory()
      if (picked) {
        setDirectory(picked)
        if (mode === 'adopt-existing' && !name.trim()) {
          const leaf = picked.replace(/[\\/]+$/, '').split(/[\\/]/).pop() ?? ''
          if (leaf) setName(leaf.slice(0, 80))
        }
      }
    } catch (cause) {
      setError(displayError(cause, '打开目录选择器失败'))
    }
  }

  const beginPreview = async () => {
    setError('')
    setPreview(null)
    setBusy(true)
    try {
      const next = await previewProject({
        kind: mode === 'create-new' ? 'create-new' : 'adopt-existing',
        requestId: requestId || newRequestId(),
        name: name.trim(),
        ...(mode === 'create-new' ? { parentDirectory: directory, inbox } : { directory, inbox }),
      })
      setPreview(next)
    } catch (cause) {
      setError(displayError(cause, '生成项目预览失败'))
    } finally {
      setBusy(false)
    }
  }

  const confirm = async () => {
    if (!preview) return
    setBusy(true)
    setError('')
    try {
      const accepted = await confirmProject({
        previewId: preview.previewId,
        requestId: preview.requestId,
        previewVersion: preview.previewVersion,
      })
      onAccepted(accepted)
      await onReload()
      onClose()
    } catch (cause) {
      setError(displayError(cause, '确认项目失败；请重新预览，不会重复创建'))
    } finally {
      setBusy(false)
    }
  }

  const renameCurrent = async () => {
    if (!project || !rename.trim()) return
    setBusy(true)
    setError('')
    try {
      const next = await renameProject(project.projectId, rename.trim(), project.bindingVersion)
      onAccepted(next)
      await onReload()
      onClose()
    } catch (cause) {
      setError(displayError(cause, '项目改名失败'))
    } finally {
      setBusy(false)
    }
  }

  const relocateCurrent = async () => {
    if (!project || !directory.trim()) return
    setBusy(true)
    setError('')
    try {
      const next = await relocateProject(project.projectId, directory, project.bindingVersion)
      onAccepted(next)
      await onReload()
      onClose()
    } catch (cause) {
      setError(displayError(cause, '项目重新定位失败'))
    } finally {
      setBusy(false)
    }
  }

  const footer = preview ? (
    <>
      <Button variant="secondary" onClick={() => setPreview(null)} disabled={busy}>返回修改</Button>
      <Button variant="primary" onClick={() => void confirm()} loading={busy}>确认并保存</Button>
    </>
  ) : mode === 'manage' ? (
    <>
      <Button variant="secondary" onClick={() => { setPreview(null); setError(''); setMode('choose') }} disabled={busy}>切换项目</Button>
      <Button variant="secondary" onClick={() => { setPreview(null); setError(''); setMode('adopt-existing') }} disabled={busy}>关联已有文件夹</Button>
    </>
  ) : (
    <>
      <Button variant="secondary" onClick={onClose} disabled={busy}>稍后再说</Button>
      {mode !== 'choose' ? <Button variant="primary" onClick={() => void beginPreview()} loading={busy} disabled={!name.trim() || !directory}>预览</Button> : null}
    </>
  )

  return (
    <Dialog
      open={open}
      onClose={() => { if (!busy) onClose() }}
      title="关联业务项目"
      description="只登记项目和已授权工作位置。先预览再确认；未选项目时可继续普通咨询。"
      size="lg"
      footer={footer}
      className="no996-project-dialog"
    >
      {error ? <Banner tone="error" role="alert">{error}</Banner> : null}
      {preview ? (
        <div className="no996-project-dialog__preview" data-project-preview="">
          <p><strong>{preview.displayName}</strong></p>
          <p>位置：{preview.directoryName}</p>
          <p>{preview.willCreateDirectory ? '确认后新建项目文件夹' : '仅关联已有文件夹，不改动原件'}</p>
          <p>{preview.willCreateInbox ? '将准备收集箱' : '不新建收集箱'}</p>
          {preview.warnings.map((warning) => <p key={warning} className="no996-project-dialog__warning">{warning}</p>)}
        </div>
      ) : mode === 'choose' ? (
        <div className="no996-project-dialog__stack">
          {projects.length === 0 ? <EmptyState title="还没有关联项目" hint="可继续咨询，或选择已有文件夹 / 由 AI 代建。" /> : (
            <div className="no996-project-dialog__list" role="list" aria-label="已有项目">
              {projects.map((row) => (
                <Button key={row.projectId} variant="secondary" onClick={() => { onAccepted(row); onClose() }} data-project-id={row.projectId}>
                  {row.displayName}{row.directoryStatus === 'missing' ? ' · 目录失联' : ''}
                </Button>
              ))}
            </div>
          )}
          <div className="no996-project-dialog__actions">
            <Button variant="secondary" onClick={() => setMode('adopt-existing')}>关联已有文件夹</Button>
            <Button variant="secondary" onClick={() => setMode('create-new')}>帮我代建</Button>
          </div>
        </div>
      ) : mode === 'manage' && project ? (
        <div className="no996-project-dialog__stack">
          <Banner tone={project.directoryStatus === 'available' ? 'info' : 'warn'}>
            {project.directoryStatus === 'available'
              ? `当前项目：${project.displayName} · 目录可用`
              : `当前项目：${project.displayName} · 目录${project.directoryStatus === 'missing' ? '失联' : '未核验'}，请重新定位，不会猜测同名替身`}
          </Banner>
          <Input label="项目显示名" value={rename} onChange={(event) => setRename(event.target.value)} maxLength={80} />
          <Button variant="secondary" onClick={() => void renameCurrent()} loading={busy} disabled={!rename.trim() || rename.trim() === project.displayName}>保存名称（保留项目 ID）</Button>
          <div className="no996-project-dialog__picker">
            <Input label="新位置（由原生目录选择器提供）" value={directory} readOnly placeholder="尚未选择文件夹" />
            <Button variant="secondary" onClick={() => void pick('directory')} disabled={busy}>选择文件夹</Button>
          </div>
          <Button variant="secondary" onClick={() => void relocateCurrent()} loading={busy} disabled={!directory || project.directoryStatus === 'available'}>重新定位并核验</Button>
          <ProjectMaterialsPanel projectId={project.projectId} pickDirectory={pickDirectory} />
        </div>
      ) : (
        <div className="no996-project-dialog__stack">
          <Segmented
            value={mode === 'create-new' ? 'create-new' : 'adopt-existing'}
            options={[{ value: 'adopt-existing', label: '已有文件夹' }, { value: 'create-new', label: '帮我代建' }]}
            onChange={(value) => { setMode(value); setPreview(null); setDirectory(''); setRequestId(newRequestId()); setError('') }}
            ariaLabel="项目位置方式"
          />
          <Input label="项目名称" value={name} onChange={(event) => setName(event.target.value)} placeholder="例如：春季新品发布" maxLength={80} />
          <div className="no996-project-dialog__picker">
            <Input label={mode === 'create-new' ? '父目录' : '项目文件夹'} value={directory} readOnly placeholder="尚未选择文件夹" />
            <Button variant="secondary" onClick={() => void pick(mode === 'create-new' ? 'parent' : 'directory')} disabled={busy}>选择文件夹</Button>
          </div>
          {mode === 'create-new' ? (
            <Checkbox checked={inbox} onChange={setInbox} label="同时新建「收集箱」" hint="仅勾选后才会在确认时创建；原件只放这里，不把未归类成果写入。" />
          ) : null}
          <p className="no996-project-dialog__hint">下一步只生成预览，不写文件；确认后 Host 才登记项目。已有目录只关联，不覆盖原件。</p>
        </div>
      )}
    </Dialog>
  )
}
