import { useEffect, useRef, useState } from 'react'
import {
  readPersonaTargetSelection,
  type PersonaTargetHandler,
} from '../target-draft.ts'

/** Local textarea selection capture for persona intro / template-copy drafts. */
export function usePersonaTextTarget(args: {
  readonly kind: 'intro' | 'templateDraft'
  readonly value: string
  readonly disabled: boolean
  readonly onTarget?: PersonaTargetHandler
}) {
  const { kind, value, disabled, onTarget } = args
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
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
  }, [kind, value, disabled])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      targetRequestRef.current += 1
    }
  }, [])

  const readSelection = (): string => {
    const input = inputRef.current
    if (!input) return ''
    const start = input.selectionStart
    const end = input.selectionEnd
    if (start === null || end === null) return ''
    return readPersonaTargetSelection(value, start, end)
  }

  const rememberSelection = (): void => {
    pendingSelectionRef.current = readSelection()
  }

  const handleTarget = async (): Promise<void> => {
    if (!onTarget || disabled || targeting || !value.trim()) return
    const pending = pendingSelectionRef.current
    const selected = readSelection()
      || (pending && value.includes(pending) ? pending : '')
    pendingSelectionRef.current = ''
    const mode: 'selection' | 'whole' = selected ? 'selection' : 'whole'
    const target = { kind, excerpt: selected || value, mode }
    const requestId = ++targetRequestRef.current
    setTargeting(true)
    setTargetNote('正在把修改位置带到原生对话，尚未发送…')
    try {
      const result = await onTarget(target)
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote(result.message)
    } catch {
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote('未能把这段人设内容带到原生对话；草稿与确认状态保持不变。')
    } finally {
      if (mountedRef.current && targetRequestRef.current === requestId) setTargeting(false)
    }
  }

  return { inputRef, rememberSelection, handleTarget, targeting, targetNote }
}
