import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowDown, ArrowUp, Check, Copy, Pencil, Star, Trash2, Wand2 } from 'lucide-react'
import {
  Button,
  Pressable,
  TextArea,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { ManualTitleItem, TitlePlatform } from '../options.ts'

export interface TitleCandidateCardProps {
  readonly uid: string
  readonly item: ManualTitleItem
  readonly index: number
  readonly platform: TitlePlatform
  readonly maxLength: number
  readonly selected: boolean
  readonly editing: boolean
  readonly editingText: string
  readonly copied: boolean
  readonly total: number
  readonly targetDisabled?: boolean
  readonly onToggleSelect: (id: string) => void
  readonly onStartEdit: (item: ManualTitleItem) => void
  readonly onEditingTextChange: (value: string) => void
  readonly onCancelEdit: () => void
  readonly onSaveEdit: (event: FormEvent<HTMLFormElement>, id: string) => void
  readonly onRemoveItem: (id: string) => void
  readonly onCopyItem: (item: ManualTitleItem) => void
  readonly onMoveItem?: (id: string, direction: -1 | 1) => void
  readonly onToggleFavorite?: (id: string) => void
  /** Optional: carry a selected phrase (or the full title) to the native chat. */
  readonly onTargetItem?: (
    item: ManualTitleItem,
    excerpt: string,
    mode: 'selection' | 'whole',
  ) => Promise<{ readonly ok: boolean; readonly message: string }>
}

/** One local title row with its edit/copy/delete controls and explicit targeting. */
export function TitleCandidateCard(props: TitleCandidateCardProps) {
  const {
    uid, item, index, total, platform, maxLength, selected, editing, editingText, copied,
    targetDisabled = false,
  } = props
  const titleRef = useRef<HTMLHeadingElement | null>(null)
  const pendingSelectionRef = useRef('')
  const targetRequestRef = useRef(0)
  const mountedRef = useRef(true)
  const [targeting, setTargeting] = useState(false)
  const [targetNote, setTargetNote] = useState('')

  useEffect(() => {
    pendingSelectionRef.current = ''
    targetRequestRef.current += 1
    setTargeting(false)
    setTargetNote('')
  }, [item.text, editing])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      targetRequestRef.current += 1
    }
  }, [])

  const readTitleSelection = (): string => {
    const container = titleRef.current
    if (!container || typeof window === 'undefined') return ''
    const selection = window.getSelection()
    if (!selection || selection.isCollapsed) return ''
    const anchor = selection.anchorNode
    const focus = selection.focusNode
    if (!anchor || !focus || !container.contains(anchor) || !container.contains(focus)) return ''
    return selection.toString().trim()
  }

  const rememberTitleSelection = (): void => {
    pendingSelectionRef.current = readTitleSelection()
  }

  const handleTarget = async (): Promise<void> => {
    if (!props.onTargetItem || editing || targetDisabled || targeting || !item.text.trim()) return
    // Mousedown stores a still-live title selection before the button clears it;
    // keyboard activation falls back to reading the current selection.
    const selectedPart = pendingSelectionRef.current || readTitleSelection()
    pendingSelectionRef.current = ''
    const mode: 'selection' | 'whole' = selectedPart ? 'selection' : 'whole'
    const requestId = ++targetRequestRef.current
    setTargeting(true)
    setTargetNote('正在把这一条标题的修改位置带到原生对话，尚未发送…')
    try {
      const result = await props.onTargetItem(item, selectedPart || item.text, mode)
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote(result.message)
    } catch {
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote('未能把这一条标题带到原生对话；本地草稿保持不变。')
    } finally {
      if (mountedRef.current && targetRequestRef.current === requestId) setTargeting(false)
    }
  }

  return (
    <li>
      <article className={`tl-card${selected ? ' is-selected' : ''}`} data-title-item={item.id}>
        <div className={`tl-card__top${editing ? ' is-editing' : ''}`}>
          <span className="tl-card__rank" aria-hidden="true">
            {String(index + 1).padStart(2, '0')}
          </span>
          <div className="tl-card__body">
            {editing ? (
              <form className="tl-editForm" onSubmit={(event) => props.onSaveEdit(event, item.id)}>
                <label className="tl-srOnly" htmlFor={`${uid}-edit-${item.id}`}>
                  编辑标题草稿
                </label>
                <TextArea
                  id={`${uid}-edit-${item.id}`}
                  className="tl-textareaWrap"
                  textareaClassName="tl-textarea"
                  rows={2}
                  maxLength={maxLength}
                  value={editingText}
                  onChange={(event) => props.onEditingTextChange(event.target.value)}
                />
                <div className="tl-editForm__actions">
                  <Button onClick={props.onCancelEdit}>取消</Button>
                  <Button type="submit" icon={<Check size={13} aria-hidden="true" />}>保存</Button>
                </div>
              </form>
            ) : (
              <>
                <h3
                  ref={titleRef}
                  className="tl-card__title"
                  onMouseUp={rememberTitleSelection}
                  onKeyUp={rememberTitleSelection}
                >
                  {item.text}
                </h3>
                <div className="tl-card__meta">
                  <span className={`tl-tag tl-tag--local ${item.origin === 'ai' ? 'tl-tag--ai' : 'tl-tag--manual'}`}>
                    {item.origin === 'ai' ? 'AI 回填' : '手动草稿'}
                  </span>
                  {item.favorite ? <span className="tl-tag tl-tag--soft">已收藏</span> : null}
                  <span className="tl-tag tl-tag--soft">发在{platform}</span>
                  <span className="tl-card__count">{item.text.length} 字</span>
                  <Pressable
                    className="tl-card__select"
                    aria-pressed={selected}
                    onClick={() => props.onToggleSelect(item.id)}
                  >
                    {selected ? '已选为改写目标' : '设为改写目标'}
                  </Pressable>
                </div>
              </>
            )}
          </div>
          {!editing ? (
            <div className="tl-card__side">
              {props.onTargetItem ? (
                <Pressable
                  className="tl-iconBtn tl-iconBtn--target"
                  data-tl-action="target-pick"
                  disabled={targetDisabled || targeting || !item.text.trim()}
                  title="先选中标题中的一小段，或在未选中时带整条；只带位置和节选，不自动发送"
                  onMouseDown={rememberTitleSelection}
                  onClick={() => void handleTarget()}
                >
                  <Wand2 size={13} aria-hidden="true" />
                  {targeting ? '正在带入…' : '指哪改'}
                </Pressable>
              ) : null}
              <Pressable
                className="tl-iconBtn"
                onClick={() => props.onCopyItem(item)}
              >
                {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                {copied ? '已复制' : '复制'}
              </Pressable>
              {props.onToggleFavorite ? (
                <Pressable
                  className="tl-iconBtn"
                  aria-pressed={Boolean(item.favorite)}
                  data-tl-action="favorite"
                  onClick={() => props.onToggleFavorite?.(item.id)}
                  title={item.favorite ? '取消收藏' : '收藏这条标题'}
                >
                  <Star size={13} aria-hidden="true" />
                  {item.favorite ? '已收藏' : '收藏'}
                </Pressable>
              ) : null}
              {props.onMoveItem ? (
                <>
                  <Pressable
                    className="tl-iconBtn"
                    disabled={index === 0}
                    data-tl-action="move-up"
                    onClick={() => props.onMoveItem?.(item.id, -1)}
                    title="上移一位，保持标题身份不变"
                  >
                    <ArrowUp size={13} aria-hidden="true" />
                    上移
                  </Pressable>
                  <Pressable
                    className="tl-iconBtn"
                    disabled={index >= total - 1}
                    data-tl-action="move-down"
                    onClick={() => props.onMoveItem?.(item.id, 1)}
                    title="下移一位，保持标题身份不变"
                  >
                    <ArrowDown size={13} aria-hidden="true" />
                    下移
                  </Pressable>
                </>
              ) : null}
              <Pressable className="tl-iconBtn" onClick={() => props.onStartEdit(item)}>
                <Pencil size={13} aria-hidden="true" />
                编辑
              </Pressable>
              <Pressable
                className="tl-iconBtn tl-iconBtn--danger"
                onClick={() => props.onRemoveItem(item.id)}
              >
                <Trash2 size={13} aria-hidden="true" />
                删除
              </Pressable>
            </div>
          ) : null}
        </div>
      </article>
      {!editing && targetNote ? (
        <p className="tl-fieldHint tl-targetNote" role="status" data-tl-target-note="">{targetNote}</p>
      ) : null}
    </li>
  )
}
