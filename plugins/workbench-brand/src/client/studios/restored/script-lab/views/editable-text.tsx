/**
 * 受控可编辑文本：值由父级传入，失焦或回车时通过 onCommit 回传。
 *
 * contenteditable 的光标与 IME 组合由本组件内部维护；它不读写宿主存储、
 * 不触发执行，也不持有页面业务状态。
 */
import { useEffect, useRef, type KeyboardEvent } from 'react'

export interface EditableTextProps {
  readonly value: string
  readonly onCommit: (next: string) => void
  readonly ariaLabel: string
  readonly placeholder?: string
  readonly className?: string
  readonly singleLine?: boolean
}

export function EditableText({ value, onCommit, ariaLabel, placeholder, className, singleLine }: EditableTextProps) {
  const ref = useRef<HTMLDivElement | null>(null)
  const focused = useRef(false)
  const lastValue = useRef(value)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (focused.current) {
      lastValue.current = value
      return
    }
    if (value !== lastValue.current || el.textContent !== value) {
      el.textContent = value
      lastValue.current = value
    }
  }, [value])

  const insertPlainText = (target: HTMLDivElement, text: string) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return
    const selection = window.getSelection()
    if (!selection || !selection.rangeCount) return
    const range = selection.getRangeAt(0)
    range.deleteContents()
    const node = document.createTextNode(text)
    range.insertNode(node)
    range.setStartAfter(node)
    range.collapse(true)
    selection.removeAllRanges()
    selection.addRange(range)
    target.normalize()
  }

  return (
    <div
      ref={ref}
      className={`slr-editable${className ? ` ${className}` : ''}`}
      contentEditable
      role="textbox"
      aria-multiline={!singleLine}
      aria-label={ariaLabel}
      data-placeholder={placeholder ?? ''}
      data-empty={!value ? '' : undefined}
      spellCheck={false}
      suppressContentEditableWarning
      onFocus={() => {
        focused.current = true
      }}
      onBlur={() => {
        focused.current = false
        const next = ref.current?.textContent ?? ''
        if (next !== lastValue.current) {
          lastValue.current = next
          onCommit(next)
        }
      }}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.currentTarget.blur()
          return
        }
        if (!event.nativeEvent.isComposing && event.key === 'Enter') {
          if (singleLine) {
            event.preventDefault()
            event.currentTarget.blur()
            return
          }
          event.preventDefault()
          insertPlainText(event.currentTarget, '\n')
        }
      }}
      onPaste={(event) => {
        event.preventDefault()
        const text = event.clipboardData.getData('text/plain')
        if (singleLine) {
          insertPlainText(event.currentTarget, text.replace(/\s+/g, ' '))
        } else {
          insertPlainText(event.currentTarget, text)
        }
      }}
    >
      {value}
    </div>
  )
}
