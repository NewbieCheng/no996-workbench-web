/**
 * Pure snapshot shape for persona field edits and candidate applications.
 * The shared `useStudioUndo` hook owns the stack; restoring a snapshot only
 * changes the local draft state and never writes history, archive or memory.
 */
import type { PersonaProfile } from './types.ts'

export interface PersonaEditSnapshot {
  readonly profile: PersonaProfile
  readonly confirmed: readonly boolean[]
  readonly source: readonly string[]
  readonly revisions: Readonly<Record<string, number>>
}

function copyProfile(profile: PersonaProfile): PersonaProfile {
  return { ...profile, accountGoals: [...profile.accountGoals] }
}

function copyRevisions(revisions: ReadonlyMap<string, number>): Record<string, number> {
  return Object.fromEntries(revisions)
}

export function capturePersonaEditSnapshot(input: {
  readonly profile: PersonaProfile
  readonly confirmed: readonly boolean[]
  readonly source: readonly string[]
  readonly revisions: ReadonlyMap<string, number>
}): PersonaEditSnapshot {
  return {
    profile: copyProfile(input.profile),
    confirmed: [...input.confirmed],
    source: [...input.source],
    revisions: copyRevisions(input.revisions),
  }
}

export function restorePersonaEditSnapshot(snapshot: PersonaEditSnapshot): {
  readonly profile: PersonaProfile
  readonly confirmed: boolean[]
  readonly source: string[]
  readonly revisions: Map<string, number>
} {
  return {
    profile: copyProfile(snapshot.profile),
    confirmed: [...snapshot.confirmed],
    source: [...snapshot.source],
    revisions: new Map(Object.entries(snapshot.revisions)),
  }
}
