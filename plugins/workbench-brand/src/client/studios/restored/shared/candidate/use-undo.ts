/**
 * Small local undo stack for studio edits and candidate applications. The
 * caller owns snapshot shape and restore; this hook never persists or calls AI.
 */
import { useCallback, useRef, useState } from 'react'
import {
  popUndoSnapshot,
  pushUndoSnapshot,
  type UndoSnapshot,
} from './model.ts'

export interface StudioUndoController<T> {
  readonly canUndo: boolean
  readonly depth: number
  readonly nextLabel: string
  /** Record the state BEFORE the mutation and return the new depth. */
  readonly push: (label: string, before: T, limit?: number) => number
  /** Pop and restore the most recent snapshot; returns its label or null. */
  readonly undo: (restore: (value: T) => void) => string | null
  readonly clear: () => void
}

export function useStudioUndo<T>(): StudioUndoController<T> {
  const stackRef = useRef<readonly UndoSnapshot<T>[]>([])
  const [depth, setDepth] = useState(0)

  const push = useCallback((label: string, before: T, limit?: number): number => {
    stackRef.current = pushUndoSnapshot(stackRef.current, { label, value: before }, limit)
    setDepth(stackRef.current.length)
    return stackRef.current.length
  }, [])

  const undo = useCallback((restore: (value: T) => void): string | null => {
    const { snapshot, rest } = popUndoSnapshot(stackRef.current)
    if (!snapshot) return null
    stackRef.current = rest
    setDepth(rest.length)
    restore(snapshot.value)
    return snapshot.label
  }, [])

  const clear = useCallback((): void => {
    stackRef.current = []
    setDepth(0)
  }, [])

  return {
    canUndo: depth > 0,
    depth,
    nextLabel: stackRef.current[stackRef.current.length - 1]?.label ?? '',
    push,
    undo,
    clear,
  }
}
