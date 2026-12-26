/**
 * Thin page wrapper around the shared useStudioUndo stack.
 *
 * Callers record the state BEFORE a mutation with `remember(label)`; undo
 * restores the latest clone through `applyNormalized`. No persistence and no
 * AI calls happen here. The header props are precomputed so the page entry
 * stays compact and the disabled state is explicit.
 */
import { useStudioUndo } from '../../shared/candidate/use-undo.ts'
import { cloneLiveDraft, cloneVideoDraft } from '../undo.ts'
import type { LiveScriptDraft, VideoScriptDraft } from '../types.ts'

export interface ScriptUndoHeaderProps {
  readonly undoAvailable: boolean
  readonly undoLabel: string
  readonly onUndo: () => void
}

export interface ScriptUndoOptions {
  /** Block undo while a run/candidate/dialog state would make restoration unsafe. */
  readonly blocked?: boolean
  /** Called after a restore with the label of the undone operation. */
  readonly onUndone?: (label: string) => void
}

export interface ScriptUndoController {
  readonly canUndo: boolean
  readonly label: string
  readonly remember: (label: string) => void
  readonly undoLast: () => string | null
  readonly clear: () => void
  readonly header: ScriptUndoHeaderProps
}

function useScriptUndo<T>(
  snapshot: T,
  applyNormalized: (next: T) => void,
  clone: (draft: T) => T,
  options: ScriptUndoOptions = {},
): ScriptUndoController {
  const stack = useStudioUndo<T>()
  const available = stack.canUndo && options.blocked !== true
  const undoLast = (): string | null => {
    if (!available) return null
    const label = stack.undo((value) => applyNormalized(clone(value)))
    if (label) options.onUndone?.(label)
    return label
  }
  return {
    canUndo: stack.canUndo,
    label: stack.nextLabel,
    remember: (label) => {
      stack.push(label, clone(snapshot))
    },
    undoLast,
    clear: stack.clear,
    header: {
      undoAvailable: available,
      undoLabel: stack.nextLabel,
      onUndo: undoLast,
    },
  }
}

export function useVideoScriptUndo(
  snapshot: VideoScriptDraft,
  applyNormalized: (next: VideoScriptDraft) => void,
  options?: ScriptUndoOptions,
): ScriptUndoController {
  return useScriptUndo(snapshot, applyNormalized, cloneVideoDraft, options)
}

export function useLiveScriptUndo(
  snapshot: LiveScriptDraft,
  applyNormalized: (next: LiveScriptDraft) => void,
  options?: ScriptUndoOptions,
): ScriptUndoController {
  return useScriptUndo(snapshot, applyNormalized, cloneLiveDraft, options)
}
