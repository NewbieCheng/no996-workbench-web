/**
 * 受控的参考图 / 素材清单编辑器。
 *
 * 只渲染 entries 并通过 onChange 提交下一份列表；不写草稿、不上传。
 */
import { useRef, useState } from 'react'
import { Plus, Trash2, Upload } from 'lucide-react'
import { Button, IconButton, Input, Pressable } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import { MAX_REF_ENTRIES, MAX_REF_NOTE, type VisualRefEntry } from '../../pages/visual-model.ts'
import type { StudioReference } from '../../types.ts'
export function ReferenceListEditor({
  entries,
  materials,
  onChange,
  title = '参考图 / 素材',
  hint = '粘贴文字参考说明，或记录本地文件名（不会上传图片）',
}: {
  entries: readonly VisualRefEntry[]
  materials?: readonly StudioReference[]
  onChange: (next: VisualRefEntry[]) => void
  title?: string
  hint?: string
}) {
  const [note, setNote] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const addEntry = (label: string, kind: 'material' | 'note' = 'note', materialId?: string) => {
    const clean = label.trim().slice(0, MAX_REF_NOTE)
    if (!clean || entries.length >= MAX_REF_ENTRIES) return
    onChange([
      ...entries,
      { id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, kind, materialId, label: clean },
    ])
  }

  return (
    <div className="rv-field">
      <div className="rv-label">
        <span>{title}</span>
        <span className="rv-count">{entries.length}/{MAX_REF_ENTRIES}</span>
      </div>
      <div className="rv-refAddRow">
        <Input
          type="text"
          className="rv-input"
          containerClassName="rv-refNoteField"
          value={note}
          maxLength={MAX_REF_NOTE}
          placeholder={hint}
          onChange={(e) => setNote(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && note.trim()) {
              e.preventDefault()
              addEntry(note)
              setNote('')
            }
          }}
        />
        <Button
          type="button"
          className="rv-btn"
          variant="outline"
          disabled={!note.trim() || entries.length >= MAX_REF_ENTRIES}
          icon={<Plus size={14} aria-hidden="true" />}
          onClick={() => { addEntry(note); setNote('') }}
        >
          添加
        </Button>
        <Button
          type="button"
          className="rv-btn"
          variant="outline"
          disabled={entries.length >= MAX_REF_ENTRIES}
          icon={<Upload size={13} aria-hidden="true" />}
          onClick={() => fileRef.current?.click()}
          title="只记录本地文件名；不会上传、附图或让模型看到图片内容"
        >
          记图名
        </Button>
        <Input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          containerClassName="rv-fileInput"
          onChange={(e) => {
            const files = Array.from(e.currentTarget.files ?? [])
            const remaining = MAX_REF_ENTRIES - entries.length
            const additions: VisualRefEntry[] = files.slice(0, remaining).map((file, idx) => ({
              id: `file-${Date.now()}-${idx}`,
              kind: 'note',
              label: `参考图名（未上传）：${file.name}`.slice(0, MAX_REF_NOTE),
            }))
            if (additions.length > 0) onChange([...entries, ...additions])
            e.currentTarget.value = ''
          }}
        />
      </div>
      <p className="rv-hint" data-visual-ref-honesty="">
        当前只支持文字参考说明；选择本地文件仅记录文件名，不会上传、作为附件附图，也不会让模型识别图片内容。
      </p>

      {materials && materials.length > 0 ? (
        <div className="rv-chips">
          {materials.slice(0, 6).map((mat) => (
            <Pressable
              key={mat.id}
              type="button"
              className="rv-chip"
              disabled={entries.length >= MAX_REF_ENTRIES}
              onClick={() => addEntry(mat.label, 'material', mat.id)}
            >
              + {mat.label}
            </Pressable>
          ))}
        </div>
      ) : null}

      {entries.length > 0 ? (
        <div className="rv-refList">
          {entries.map((entry) => (
            <div key={entry.id} className="rv-refItem">
              <div className="rv-refItemMain">
                <span className="rv-refTag">{entry.kind === 'material' ? '素材' : '参考'}</span>
                <span className="rv-refItemText">{entry.label}</span>
              </div>
              <IconButton
                type="button"
                className="rv-iconBtn"
                label="移除参考"
                icon={<Trash2 size={13} aria-hidden="true" />}
                onClick={() => onChange(entries.filter((item) => item.id !== entry.id))}
              />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
