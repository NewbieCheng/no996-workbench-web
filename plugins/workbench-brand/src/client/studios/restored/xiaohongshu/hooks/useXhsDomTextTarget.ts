/**
 * Local targeting for read-only Xiaohongshu text (AI suggestions and reference
 * breakdown blocks). Captures a live DOM range wholly inside the text node(s)
 * supplied in `rootRef`; invalid or external selections fall back to nothing.
 * Never appends, regenerates, redraws, persists or sends.
 */
import { useEffect, useRef, useState, type RefObject } from 'react'
import {
  readXhsTextTargetSelection,
  xhsTextTargetFieldLabel,
  xhsTextTargetKey,
  type XhsTextTarget,
  type XhsTextTargetHandler,
} from '../text-target-draft.ts'

export interface UseXhsDomTextTargetArgs {
  readonly field: 'suggestion' | 'breakdown'
  readonly value: string
  /** Stable item identity from the draft; legacy callers may omit it. */
  readonly itemId?: string
  readonly itemIndex: number
  readonly rootRef: RefObject<HTMLElement | null>
  readonly disabled: boolean
  readonly onTarget?: XhsTextTargetHandler
}

export interface XhsTextTargetNoteLike {
  readonly tone: 'sending' | 'done' | 'error'
  readonly text: string
}

function readVisibleSelection(root: HTMLElement | null): string {
  if (!root || typeof window === 'undefined') return ''
  const selection = window.getSelection()
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return ''
  const range = selection.getRangeAt(0)
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return ''
  const full = root.textContent ?? ''
  const selected = range.toString()
  if (!full.trim() || !selected.trim()) return ''
  try {
    const before = root.ownerDocument.createRange()
    before.selectNodeContents(root)
    before.setEnd(range.startContainer, range.startOffset)
    const start = before.toString().length
    return readXhsTextTargetSelection(full, start, start + selected.length)
  } catch {
    return ''
  }
}

export function useXhsDomTextTarget({
  field,
  value,
  itemId,
  itemIndex,
  rootRef,
  disabled,
  onTarget,
}: UseXhsDomTextTargetArgs) {
  const pendingSelectionRef = useRef('')
  const requestRef = useRef(0)
  const inFlightRef = useRef(false)
  const mountedRef = useRef(true)
  const [targeting, setTargeting] = useState(false)
  const [note, setNote] = useState<XhsTextTargetNoteLike | null>(null)
  const label = xhsTextTargetFieldLabel(field, itemIndex)

  useEffect(() => {
    pendingSelectionRef.current = ''
    requestRef.current += 1
    inFlightRef.current = false
    setTargeting(false)
    setNote(null)
  }, [field, itemId, itemIndex, value, disabled])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      requestRef.current += 1
      inFlightRef.current = false
    }
  }, [])

  const rememberSelection = (): void => {
    if (!onTarget) return
    pendingSelectionRef.current = readVisibleSelection(rootRef.current)
  }

  const handleTarget = async (): Promise<void> => {
    if (!onTarget || disabled || targeting || inFlightRef.current || !value.trim()) return
    const selected = pendingSelectionRef.current || readVisibleSelection(rootRef.current)
    pendingSelectionRef.current = ''
    const target: XhsTextTarget = {
      field,
      excerpt: selected || value,
      mode: selected ? 'selection' : 'whole',
      targetId: xhsTextTargetKey(field, { itemId, itemIndex }),
      ...(itemId ? { itemId } : {}),
      itemIndex,
    }
    const requestId = ++requestRef.current
    inFlightRef.current = true
    setTargeting(true)
    setNote({ tone: 'sending', text: `正在把${label}的修改位置带到原生对话，尚未发送…` })
    try {
      const outcome = await onTarget(target)
      if (!mountedRef.current || requestRef.current !== requestId) return
      setNote({ tone: outcome.ok ? 'done' : 'error', text: outcome.message })
    } catch {
      if (!mountedRef.current || requestRef.current !== requestId) return
      setNote({ tone: 'error', text: `未能把${label}带到原生对话；草稿、逐页图片与历史保持不变。` })
    } finally {
      if (mountedRef.current && requestRef.current === requestId) {
        inFlightRef.current = false
        setTargeting(false)
      }
    }
  }

  return {
    rememberSelection,
    targeting,
    note,
    handleTarget,
  }
}
