/**
 * Observe the real execution bridge snapshot when the host exposes it.
 *
 * The normal StudioExecutionAdapter contract only has status()/submit(); a
 * bridge may additionally expose getSnapshot()/subscribe(). Anything else is
 * treated as unavailable so ProcessPanel stays honest instead of inventing
 * steps. No timer, polling, or synthetic progress lives here.
 */
import { useEffect, useState } from 'react'
import type { StudioExecutionAdapter } from '../../../types.ts'
import { readScriptRunSnapshot } from '../run-steps.ts'
import type { ScriptRunSnapshotView } from '../types.ts'

type ObservableExecution = StudioExecutionAdapter & {
  readonly getSnapshot?: () => unknown
  readonly subscribe?: (listener: () => void) => () => void
}

export function useScriptRunSnapshot(
  execution: StudioExecutionAdapter | null | undefined,
  injected?: unknown,
): ScriptRunSnapshotView | null {
  const injectedSnapshot = injected === undefined ? null : readScriptRunSnapshot(injected)
  const [snapshot, setSnapshot] = useState<unknown>(() => {
    if (injected !== undefined) return injected
    const observable = execution as ObservableExecution | null | undefined
    return typeof observable?.getSnapshot === 'function' ? observable.getSnapshot() : null
  })

  useEffect(() => {
    if (injected !== undefined) {
      setSnapshot(injected)
      return undefined
    }
    const observable = execution as ObservableExecution | null | undefined
    if (typeof observable?.getSnapshot !== 'function') {
      setSnapshot(null)
      return undefined
    }
    const sync = (): void => {
      setSnapshot(observable.getSnapshot?.())
    }
    sync()
    if (typeof observable.subscribe !== 'function') return undefined
    return observable.subscribe(sync)
  }, [execution, injected])

  return injectedSnapshot ?? readScriptRunSnapshot(snapshot)
}
