/**
 * Local one-step/multi-step undo for manual field edits (including clearing a
 * field) and AI candidate applications. Uses the shared useStudioUndo stack;
 * restoring a snapshot only changes page draft state.
 */
import { useCallback } from 'react'
import { useStudioUndo } from '../../shared/candidate/use-undo.ts'
import { capturePersonaEditSnapshot, type PersonaEditSnapshot } from '../undo.ts'
import type { PersonaProfile } from '../types.ts'

export interface UsePersonaEditUndoArgs {
  readonly profileRef: { readonly current: PersonaProfile }
  readonly confirmedRef: { readonly current: readonly boolean[] }
  readonly sourceRef: { readonly current: readonly string[] }
  readonly revisionsRef: { readonly current: ReadonlyMap<string, number> }
  readonly recordManualSource: () => void
  readonly restore: (snapshot: PersonaEditSnapshot) => void
}

export function usePersonaEditUndo(args: UsePersonaEditUndoArgs) {
  const {
    profileRef, confirmedRef, sourceRef, revisionsRef, recordManualSource, restore,
  } = args
  const { canUndo, nextLabel, push, undo, clear } = useStudioUndo<PersonaEditSnapshot>()

  /** Record the state BEFORE a mutation; callers push once per applied batch. */
  const rememberBefore = useCallback((label: string): void => {
    recordManualSource()
    push(label, capturePersonaEditSnapshot({
      profile: profileRef.current,
      confirmed: confirmedRef.current,
      source: sourceRef.current,
      revisions: revisionsRef.current,
    }))
  }, [confirmedRef, profileRef, push, recordManualSource, revisionsRef, sourceRef])

  const handleUndo = useCallback((): string | null => {
    return undo((snapshot) => restore(snapshot))
  }, [restore, undo])

  return { canUndo, nextLabel, rememberBefore, handleUndo, clear }
}
