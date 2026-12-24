import type { StudioPageId, StudioStorage } from './studios/types.ts'
import { studioMutationId } from './studio-storage.ts'

/**
 * Serialize run-status persistence so a later completed snapshot can never be
 * overtaken by an earlier "running" request from the same bridge.
 */
export function createSerializedRunPersister(
  storage: StudioStorage,
  pageId: StudioPageId,
  options: { readonly projectId?: string | null; readonly mutationId?: () => string } = {},
): (run: Record<string, unknown>) => void {
  let chain: Promise<void> = Promise.resolve()
  return (run) => {
    const runId = typeof run.runId === 'string' ? run.runId : ''
    const saveRun = storage.saveRun
    if (!runId || typeof saveRun !== 'function') return
    const snapshot = JSON.parse(JSON.stringify(run)) as Record<string, unknown>
    const mutationId = (options.mutationId ?? studioMutationId)()
    chain = chain
      .catch(() => { /* previous telemetry failure must not block the next status */ })
      .then(async () => {
        await saveRun.call(storage, {
          pageId,
          projectId: options.projectId ?? null,
          mutationId,
          run: snapshot,
        })
      })
      .catch(() => { /* official run remains observable in the right dock */ })
  }
}
