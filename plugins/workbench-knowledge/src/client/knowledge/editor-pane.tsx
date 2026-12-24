import { useEffect, useRef, useState } from 'react'
import { IconBrowseOutlineRegular, IconChevronLeftOutlineRegular, IconClockOutlineRegular, IconCompareSplitOutlineRegular, IconCopyOutlineRegular, IconEditOutlineRegular, IconEllipsisOutlineRegular, IconEyeOutlineRegular, IconFolderOpenRegular, IconTrashOutlineRegular, fileSizeText, writeClipboard } from '@deepseek-ai/dsh-client-ui-primitives'
import { Banner, Button, ConfirmDialog, Dialog, EmptyState, IconButton, Input, MenuButton, Segmented, Select, SkeletonRows, TextArea } from '../../../../../shared/workbench-ui/client/ui'
import { buildDirOptions, editorModeOf, effectiveEditorView, formatTime, type EditorState } from './model'
import { MarkdownReader } from './reader'

type EditorPaneProps = {
  editor: EditorState | null
  meta?: any | null
  saving: boolean
  busy: boolean
  readOnly: boolean
  saveError: string | null
  notice: string | null
  projectOf: any | null
  allDirs: any[]
  knownFiles?: ReadonlySet<string> | null
  openInSidebar?: (rel: string) => Promise<void>
  onOpenFile: (rel: string) => void
  onChange: (value: string) => void
  onSave: () => void
  onReload: () => void
  onDiscard: () => void
  onDelete: () => void
  onMove: (toDir: string, newName: string) => Promise<boolean>
  onSetDelivery?: () => void
  onBack: () => void
}

export function EditorPane({ editor, meta, saving, busy, readOnly, saveError, notice, projectOf, allDirs, knownFiles, openInSidebar, onOpenFile, onChange, onSave, onReload, onDiscard, onDelete, onMove, onSetDelivery, onBack }: EditorPaneProps) {
  const [editorView, setEditorView] = useState<'read' | 'edit'>('read')
  const [moveOpen, setMoveOpen] = useState(false)
  const [moveDir, setMoveDir] = useState('')
  const [moveName, setMoveName] = useState('')
  const [moving, setMoving] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [splitError, setSplitError] = useState<string | null>(null)
  const [splitBusy, setSplitBusy] = useState(false)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setEditorView('read')
    setMoveOpen(false)
    setMoving(false)
    setDeleteOpen(false)
    setSplitError(null)
    setSplitBusy(false)
    setCopyState('idle')
    if (copyTimerRef.current) { clearTimeout(copyTimerRef.current); copyTimerRef.current = null }
  }, [editor?.rel])

  useEffect(() => () => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
  }, [])

  if (!editor) {
    return (
      <div className="nkb-editor-empty" data-nkb-editor-empty="">
        <EmptyState
          icon={<IconBrowseOutlineRegular size={18} />}
          title="选择左侧文档开始阅读或编辑"
          hint="也可以直接在本地用任意编辑器修改文件，这里会自动更新。"
        />
      </div>
    )
  }
  const originalDir = editor.rel.includes('/') ? editor.rel.slice(0, editor.rel.lastIndexOf('/')) : ''
  const mode = editorModeOf(editor, readOnly)
  const canMove = mode === 'editable' && !editor.dirty
  const effectiveView = effectiveEditorView(mode, editorView)
  const updatedAt = editor.updatedAt ?? null
  const sizeText = typeof editor.size === 'number' && Number.isFinite(editor.size) ? fileSizeText(editor.size) : null
  const relParts = editor.rel.split('/')
  const copyLabel = copyState === 'copied' ? '路径已复制' : copyState === 'failed' ? '复制失败' : '复制路径'

  const openMove = () => {
    setMoveDir(originalDir)
    setMoveName(editor.rel.split('/').pop() || '')
    setMoveOpen(true)
  }
  const submitMove = async () => {
    if (moving) return
    setMoving(true)
    try {
      const ok = await onMove(moveDir, moveName)
      if (ok) setMoveOpen(false)
    } finally {
      setMoving(false)
    }
  }
  const copyPath = async () => {
    let ok = false
    try { ok = await writeClipboard(editor.rel) } catch { ok = false }
    setCopyState(ok ? 'copied' : 'failed')
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    copyTimerRef.current = setTimeout(() => {
      copyTimerRef.current = null
      setCopyState('idle')
    }, 1800)
  }
  const handleSplit = async () => {
    if (!openInSidebar || splitBusy) return
    setSplitError(null)
    setSplitBusy(true)
    try {
      await openInSidebar(editor.rel)
    } catch (e) {
      const message = e instanceof Error && e.message ? e.message : '无法在右侧栏打开阅读标签，请稍后重试。'
      setSplitError(message)
    } finally {
      setSplitBusy(false)
    }
  }
  const moveDirOptions = buildDirOptions(allDirs, moveDir)

  return (
    <div className="nkb-editor" data-nkb-editor={editor.rel} data-nkb-editor-mode={mode} data-nkb-editor-view={effectiveView}>
      <div className="nkb-editor__head">
        <div className="nkb-editor__title">
          <IconButton
            label="返回资料列表"
            icon={<IconChevronLeftOutlineRegular size={18} />}
            size="sm"
            onClick={onBack}
            data-nkb-back=""
          />
          <nav className="nkb-crumb" data-nkb-editor-path="" aria-label="文档路径" title={editor.rel}>
            {relParts.map((part, index) => (
              <span key={`${part}-${index}`} className="nkb-crumb__part">
                {index > 0 ? <span className="nkb-crumb__sep" aria-hidden="true">/</span> : null}
                <span className={index === relParts.length - 1 ? 'nkb-crumb__leaf' : 'nkb-crumb__dir'}>{part}</span>
              </span>
            ))}
          </nav>
        </div>
        <div className="nkb-editor__actions">
          {projectOf && onSetDelivery ? (
            <Button
              variant="outline"
              size="sm"
              onClick={onSetDelivery}
              disabled={busy || readOnly || editor.loading || editor.dirty}
              title={editor.dirty ? '请先保存草稿' : '设为该项目的最新交付'}
              data-nkb-set-delivery=""
            >
              设为最新交付
            </Button>
          ) : null}
          {mode === 'editable' ? (
            <Segmented<'read' | 'edit'>
              size="sm"
              ariaLabel="阅读或编辑"
              value={effectiveView}
              onChange={(value) => setEditorView(value)}
              options={[
                { value: 'read', label: <><IconEyeOutlineRegular size={14} />阅读</>, data: { 'data-nkb-edit-toggle': 'read' } },
                { value: 'edit', label: <><IconEditOutlineRegular size={14} />编辑</>, data: { 'data-nkb-edit-toggle': 'edit' } },
              ]}
            />
          ) : null}
          <IconButton
            label={copyLabel}
            icon={<IconCopyOutlineRegular size={15} />}
            size="sm"
            onClick={() => void copyPath()}
            data-nkb-copy-path=""
            data-copy-state={copyState}
          />
          {openInSidebar ? (
            <Button
              variant="outline"
              size="sm"
              icon={<IconCompareSplitOutlineRegular size={15} />}
              onClick={() => void handleSplit()}
              disabled={splitBusy || editor.loading}
              aria-label="在对话右侧分屏阅读"
              data-nkb-split=""
            >
              分屏阅读
            </Button>
          ) : null}
          <MenuButton
            tooltip="更多操作"
            icon={<IconEllipsisOutlineRegular size={16} />}
            size="sm"
            menuData={{ 'data-nkb-more-menu': '' }}
            triggerData={{ 'data-nkb-more': '' }}
            items={[
              {
                key: 'move',
                label: '移动…',
                icon: <IconFolderOpenRegular size={15} />,
                disabled: !canMove || busy || moving,
                onSelect: openMove,
                data: { 'data-nkb-open-move': '' },
              },
              {
                key: 'delete',
                label: '删除…',
                icon: <IconTrashOutlineRegular size={15} />,
                danger: true,
                disabled: !editor.editable || busy || editor.loading || readOnly,
                onSelect: () => setDeleteOpen(true),
                data: { 'data-nkb-delete': '' },
              },
            ]}
          />
        </div>
      </div>
      <div className="nkb-editor__statusline">
        {editor.loading ? <span className="nkb-status">载入中…</span>
          : editor.dirty ? <span className="nkb-status nkb-status--warn" data-nkb-dirty="">有未保存更改</span>
            : <span className="nkb-status nkb-status--ok" data-nkb-saved="">已保存</span>}
        {updatedAt ? (
          <span className="nkb-editor__metaitem">
            <IconClockOutlineRegular size={12} /> {formatTime(updatedAt)}
          </span>
        ) : null}
        {sizeText ? <span className="nkb-editor__metaitem">{sizeText}</span> : null}
        {projectOf ? <span className="nkb-editor__metaitem">属于项目：{projectOf.name}</span> : null}
      </div>
      {splitError ? (
        <Banner
          tone="error"
          role="alert"
          data-nkb-split-error=""
          action={<Button variant="ghost" size="sm" onClick={() => setSplitError(null)} data-nkb-dismiss-split-error="">关闭</Button>}
        >
          {splitError}
        </Banner>
      ) : null}
      {notice ? <Banner tone="ok" role="status" data-nkb-editor-notice="">{notice}</Banner> : null}
      {saveError ? <Banner tone="error" role="alert" data-nkb-save-error="">{saveError}</Banner> : null}
      {editor.conflict ? (
        <Banner
          tone="warn"
          role="alert"
          data-nkb-conflict=""
          action={<Button variant="outline" size="sm" onClick={onReload} data-nkb-reload-disk="">重新载入磁盘版本（放弃草稿）</Button>}
        >
          <strong>保存冲突（409）：</strong>文件已被外部修改，你的草稿仍保留在这里，未覆盖磁盘版本。
        </Banner>
      ) : null}
      {mode === 'loading' ? (
        <div className="nkb-editor__loading" role="status" aria-live="polite">
          <SkeletonRows rows={6} label="正在载入文档…" />
        </div>
      ) : mode === 'binary' ? (
        <div className="nkb-editor__notice" data-nkb-editor-notice-binary="">
          <EmptyState compact title="二进制或非文本文件" hint="已在知识库中登记，当前只读展示；请用本地应用打开原文件。" />
        </div>
      ) : mode === 'too-large' ? (
        <div className="nkb-editor__notice" data-nkb-editor-notice-too-large="">
          <EmptyState compact title="文档超过 1 MiB" hint="为避免卡顿暂不在面板内展示，可直接用本地编辑器打开。" />
        </div>
      ) : effectiveView === 'read' ? (
        <>
          <div className="nkb-editor__read">
            <MarkdownReader
              rel={editor.rel}
              content={editor.content}
              knownFiles={knownFiles}
              onOpenFile={onOpenFile}
              emptyHint="点击「编辑」开始写入内容。"
            />
            {mode === 'unsupported' ? (
              <Banner tone="info" role="status" data-nkb-editor-notice-unsupported="">此类型仅支持只读预览，不能在面板内编辑。</Banner>
            ) : null}
            {mode === 'locked' ? (
              <Banner tone="warn" role="status" data-nkb-editor-notice-locked="">当前知识库为只读模式（{meta?.lockConflict ? '另一个实例正在写入此目录' : '按只读方式连接'}），可以查看但不能保存修改。</Banner>
            ) : null}
          </div>
        </>
      ) : (
        <>
          <TextArea
            containerClassName="nkb-editor__field"
            className="nkb-editor__textarea"
            value={editor.content}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 's' || e.key === 'S')) {
                e.preventDefault()
                if (!saving && !busy && editor.dirty) onSave()
              }
            }}
            aria-label="文档内容"
            data-nkb-textarea=""
            spellCheck={false}
          />
          <div className="nkb-editor__foot">
            <span className="nkb-editor__hint">支持 Markdown / YAML Frontmatter；保存前会校验文件哈希，外部修改会产生 409 冲突而不会覆盖。Ctrl/⌘+S 保存。</span>
            <div className="nkb-editor__footactions">
              <Button variant="ghost" size="sm" onClick={onDiscard} disabled={saving || busy || !editor.dirty} data-nkb-discard="">放弃更改</Button>
              <Button variant="primary" size="sm" onClick={onSave} disabled={saving || busy || !editor.dirty} data-nkb-save="">
                {saving ? '保存中…' : '保存文档'}
              </Button>
            </div>
          </div>
        </>
      )}
      <Dialog
        open={moveOpen}
        onClose={() => { if (!moving) setMoveOpen(false) }}
        title="移动文档"
        description="移动前会再次确认；文档 ID 与引用保持不变。"
        size="md"
        footer={(
          <>
            <Button variant="outline" onClick={() => setMoveOpen(false)} disabled={moving} data-nkb-move-cancel="">取消</Button>
            <Button
              variant="primary"
              onClick={() => void submitMove()}
              loading={moving}
              disabled={moving || busy || !moveDir}
              data-nkb-move-confirm=""
            >{moving ? '移动中…' : '确认移动'}</Button>
          </>
        )}
      >
        <div className="wb-form wb-form--wide" data-nkb-move-form="">
          <Select
            variant="field"
            label="目标目录"
            ariaLabel="移动目标目录"
            value={moveDir}
            onChange={setMoveDir}
            options={moveDirOptions}
            triggerData={{ 'data-nkb-move-dir': '' }}
          />
          <Input
            label="文件名"
            aria-label="移动后的文件名"
            data-nkb-move-name=""
            value={moveName}
            onChange={(e) => setMoveName(e.target.value)}
          />
          <p className="nkb-hint">移动前会再次确认；文档 ID 与引用保持不变。</p>
        </div>
      </Dialog>
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => { setDeleteOpen(false); onDelete() }}
        title="删除文档"
        message={`确定删除「${editor.rel}」吗？文件会移入知识库回收站（.no996/trash），不会立即永久删除。`}
        confirmLabel="移入回收站"
        cancelLabel="取消"
        tone="danger"
        confirmData={{ 'data-nkb-confirm-btn': '' }}
      />
    </div>
  )
}
