/**
 * Per-field local targeting for the controlled Xiaohongshu preview inputs.
 * Keeps pending selection, stale continuation and note state local to one
 * field; never modifies the draft or starts a model/image action.
 */
import { useEffect, useRef, useState, type RefObject } from 'react'
import {
  readXhsTextTargetSelection,
  xhsTextTargetFieldLabel,
  xhsTextTargetKey,
  type XhsTextTarget,
  type XhsTextTargetField,
  type XhsTextTargetHandler,
} from '../text-target-draft.ts'

export interface UseXhsTextTargetArgs<T extends HTMLInputElement | HTMLTextAreaElement> {
  readonly field: XhsTextTargetField
  readonly value: string
  /** Stable page identity for the current page's caption. */
  readonly pageId?: string
  readonly pageIndex?: number
  readonly itemIndex?: number
  readonly inputRef: RefObject<T | null>
  readonly disabled: boolean
  readonly onTarget?: XhsTextTargetHandler
}

export interface XhsTextTargetNote {
  readonly tone: 'sending' | 'done' | 'error'
  readonly text: string
}

export function useXhsTextTarget<T extends HTMLInputElement | HTMLTextAreaElement>({
  field,
  value,
  pageId,
  pageIndex,
  itemIndex,
  inputRef,
  disabled,
  onTarget,
}: UseXhsTextTargetArgs<T>) {
  const pendingSelectionRef = useRef('')
  const requestRef = useRef(0)
  const inFlightRef = useRef(false)
  const mountedRef = useRef(true)
  const [targeting, setTargeting] = useState(false)
  const [note, setNote] = useState<XhsTextTargetNote | null>(null)
  const index = field === 'caption' ? pageIndex : itemIndex
  const label = xhsTextTargetFieldLabel(field, index)

  useEffect(() => {
    pendingSelectionRef.current = ''
    requestRef.current += 1
    inFlightRef.current = false
    setTargeting(false)
    setNote(null)
  }, [field, pageId, pageIndex, itemIndex, value, disabled])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      requestRef.current += 1
      inFlightRef.current = false
    }
  }, [])

  const readSelection = (): string => {
    const input = inputRef.current
    if (!input) return ''
    return readXhsTextTargetSelection(value, input.selectionStart ?? -1, input.selectionEnd ?? -1)
  }

  const rememberSelection = (): void => {
    if (!onTarget) return
    pendingSelectionRef.current = readSelection()
  }

  const handleTarget = async (): Promise<void> => {
    if (!onTarget || disabled || targeting || inFlightRef.current || !value.trim()) return
    // mousedown remembers the live input selection before the button takes focus.
    const selected = pendingSelectionRef.current || readSelection()
    pendingSelectionRef.current = ''
    const target: XhsTextTarget = {
      field,
      excerpt: selected || value,
      mode: selected ? 'selection' : 'whole',
      targetId: xhsTextTargetKey(field, { pageId, pageIndex, itemIndex }),
      ...(field === 'caption' && pageId ? { pageId } : {}),
      ...(field === 'caption' ? { pageIndex } : {}),
      ...(field === 'suggestion' || field === 'breakdown' ? { itemIndex } : {}),
    }
    const requestId = ++requestRef.current
    inFlightRef.current = true
    setTargeting(true)
    setNote({
      tone: 'sending',
      text: `正在把${label}的修改位置带到原生对话，尚未发送…`,
    })
    try {
      const outcome = await onTarget(target)
      if (!mountedRef.current || requestRef.current !== requestId) return
      setNote({ tone: outcome.ok ? 'done' : 'error', text: outcome.message })
    } catch {
      if (!mountedRef.current || requestRef.current !== requestId) return
      setNote({
        tone: 'error',
        text: `未能把${label}带到原生对话；草稿、逐页图片与历史保持不变。`,
      })
    } finally {
      if (mountedRef.current && requestRef.current === requestId) {
        inFlightRef.current = false
        setTargeting(false)
      }
    }
  }

  return {
    bind: {
      onMouseUp: rememberSelection,
      onKeyUp: rememberSelection,
      onSelect: rememberSelection,
    },
    rememberSelection,
    handleTarget,
    targeting,
    note,
  }
}
