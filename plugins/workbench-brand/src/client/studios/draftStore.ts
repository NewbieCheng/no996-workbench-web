/**
 * In-memory studio draft store.
 *
 * Deliberately memory-only: drafts survive leaving and re-entering a studio
 * page within the same page session, and are lost on reload or plugin unload.
 * Nothing here writes browser storage, the host, or project records. The store
 * is keyed by space + project + page so switching projects or spaces never
 * mixes drafts.
 */
import type { StudioLocalState, StudioPageId } from './types.ts'

const drafts = new Map<string, StudioLocalState>()

export interface StudioScopeIdentity {
  readonly spaceId?: string
  readonly projectId?: string | null
}

export function studioScopeKey(pageId: StudioPageId, scope?: StudioScopeIdentity): string {
  const space = typeof scope?.spaceId === 'string' && scope.spaceId.trim() ? scope.spaceId.trim() : 'default-space'
  const project = typeof scope?.projectId === 'string' && scope.projectId.trim() ? scope.projectId.trim() : 'no-project'
  return `${space}::${project}::${pageId}`
}

export function cloneStudioState(state: StudioLocalState): StudioLocalState {
  return {
    form: { ...state.form, params: { ...state.form.params } },
    items: state.items.map((item) => ({ ...item })),
    versions: state.versions.map((version) => ({
      ...version,
      form: { ...version.form, params: { ...version.form.params } },
      items: version.items.map((item) => ({ ...item })),
    })),
    revision: state.revision,
  }
}

export function readStudioDraft(key: string): StudioLocalState | null {
  const stored = drafts.get(key)
  return stored ? cloneStudioState(stored) : null
}

export function writeStudioDraft(key: string, state: StudioLocalState): void {
  drafts.set(key, cloneStudioState(state))
}

export function hasStudioDraft(key: string): boolean {
  return drafts.has(key)
}

/** Clear all in-memory drafts (used on explicit reset and by isolated tests). */
export function clearStudioDraftMemory(): void {
  drafts.clear()
}
