/**
 * Runtime construction and lifecycle for the memory Host plugin.
 *
 * Still the SAME MyBrain single writer and No996 Memory Engine services used
 * by the local workbench (`server/brain`, `server/memory-engine`), opened
 * against an explicitly resolved space data root. This module only owns the
 * wiring, timer shutdown and the request/rebind gate that drains in-flight
 * requests before `POST /config` swaps runtimes.
 */
import { join } from 'node:path'
import { createBrainService } from '../../../../server/brain/index.ts'
import { createMemoryEngine } from '../../../../server/memory-engine/index.ts'
import { createMemoryAutomation } from '../../../../server/memory-engine/auto.ts'
import { PRINCIPAL_ID } from './contract.js'
import { STARTER_MEMORIES } from './starter-memories.js'

/**
 * Build the runtime factory bound to the plugin config snapshot. Service
 * construction failures resolve to an unconfigured runtime with
 * `SERVICE_INIT_FAILED` instead of leaking a partially initialized service.
 */
export function createRuntimeFactory({ allowWrites, env, knowledgeProvider }) {
  return function createRuntime(resolution) {
    if (!resolution.configured) return { resolution, brain: null, engine: null, auto: null }
    try {
      const brain = createBrainService({
        rootDir: resolution.root,
        principalId: PRINCIPAL_ID,
        searchIndexPath: join(resolution.root, 'workbench', 'brain', 'search-index.sqlite'),
        // Read-only Hosts never seed: only a writable runtime hands MyBrain the
        // optional starter documents (which still apply only to a blank vault).
        ...(allowWrites === false ? {} : { starterDocuments: STARTER_MEMORIES }),
      })
      const engine = createMemoryEngine({ rootDir: resolution.root, brain })
      const auto =
        allowWrites === false
          ? null
          : createMemoryAutomation({
              rootDir: resolution.root,
              brain,
              spaceId: env.NO996_SPACE_ID || 'default',
              workspaceDir: resolution.root,
              knowledge: knowledgeProvider,
              nativeDefaults: true,
            })
      return { resolution, brain, engine, auto }
    } catch {
      return {
        resolution: { ...resolution, configured: false, root: null, code: 'SERVICE_INIT_FAILED' },
        brain: null,
        engine: null,
        auto: null,
      }
    }
  }
}

export function closeRuntime(runtime) {
  try {
    runtime?.auto?.close?.()
    runtime?.engine?.close()
  } catch {
    // Releasing timers must never throw during rebind or plugin unload.
  }
}

/**
 * Coordinate runtime leases with `POST /config` rebinds and plugin unload:
 * - requests wait while a rebind is in progress; a disposed plugin rejects
 *   new leases with `null` (the adapter sends 503 PLUGIN_DISPOSED);
 * - a rebind waits for all active leases to end before swapping runtimes;
 * - disposing wakes every waiter without closing active leases early.
 */
export function createRequestGate() {
  let disposed = false
  let activeRequests = 0
  let rebinding = false
  const rebindWaiters = []
  const swapWaiters = []
  const configWaiters = []

  async function acquire(getRuntime) {
    while (rebinding && !disposed) {
      await new Promise((resolveWait) => rebindWaiters.push(resolveWait))
    }
    if (disposed) return null
    activeRequests += 1
    const runtime = typeof getRuntime === 'function' ? getRuntime() : getRuntime
    let ended = false
    return {
      runtime,
      end() {
        if (ended) return
        ended = true
        activeRequests -= 1
        if (activeRequests === 0) {
          for (const wake of swapWaiters.splice(0)) wake()
        }
      },
    }
  }

  async function beginRebind() {
    while (rebinding) {
      await new Promise((resolveWait) => configWaiters.push(resolveWait))
    }
    rebinding = true
    while (activeRequests > 0) {
      await new Promise((resolveWait) => swapWaiters.push(resolveWait))
    }
  }

  function endRebind() {
    rebinding = false
    for (const wake of rebindWaiters.splice(0)) wake()
    for (const wake of configWaiters.splice(0)) wake()
  }

  function dispose() {
    disposed = true
    for (const wake of rebindWaiters.splice(0)) wake()
    for (const wake of configWaiters.splice(0)) wake()
    for (const wake of swapWaiters.splice(0)) wake()
  }

  return { acquire, beginRebind, endRebind, dispose, isDisposed: () => disposed }
}
