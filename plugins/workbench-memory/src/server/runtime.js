/**
 * Runtime construction and lifecycle for the memory Host plugin.
 *
 * Still the SAME MyBrain single writer and No996 Memory Engine services used
 * by the local workbench (`server/brain`, `server/memory-engine`), opened
 * against an explicitly resolved space data root. This module only owns the
 * wiring, timer shutdown and the request/rebind gate that drains in-flight
 * requests before `POST /config` swaps runtimes.
 */
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { createBrainService } from '../../../../server/brain/index.ts'
import { createMemoryEngine } from '../../../../server/memory-engine/index.ts'
import { createMemoryAutomation } from '../../../../server/memory-engine/auto.ts'
import { PRINCIPAL_ID } from './contract.js'
import { STARTER_MEMORIES } from './starter-memories.js'

/**
 * Optional demo proposals, seeded only when the operator explicitly sets
 * `NO996_WORKBENCH_DEMO_EXAMPLES=1` on a writable runtime. They are ordinary
 * pending Brain proposals (source text marked as a demo example) so the boss
 * demo can accept/reject them like real suggestions; normal vaults never see
 * them. Dedupe is by exact title + source text across every proposal status,
 * so restarts, rejections and acceptances never resurrect a copy.
 */
const DEMO_EXAMPLE_PROPOSALS = Object.freeze([
  Object.freeze({
    key: 'activity-copy',
    type: 'writing_rule',
    title: '活动文案不要太夸张',
    body: '写活动邀请时，先说清楚参加者能学到什么，避免使用“错过再等一年”这样的催促语。',
    sourceText: '演示示例：活动邀请文案不要太夸张，先说参加者能学到什么。',
    rationale: '演示示例：用于展示“等待我确认”流程的示例建议，确认或拒绝都不会影响已有正式记忆。',
  }),
  Object.freeze({
    key: 'wechat-title',
    type: 'writing_rule',
    title: '公众号标题更克制',
    body: '公众号标题避免夸张感叹号，更克制。',
    sourceText: '演示示例：公众号标题更克制，少用夸张感叹号。',
    rationale: '演示示例：用于展示“等待我确认”流程的示例建议，确认或拒绝都不会影响已有正式记忆。',
  }),
])

function demoRequestId(key) {
  const hex = createHash('sha256').update(`no996-demo-proposal:${key}`, 'utf8').digest('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

async function seedDemoExampleProposals(brain) {
  if (!brain || typeof brain.snapshot !== 'function' || typeof brain.proposalCreate !== 'function') return
  const snapshot = await brain.snapshot()
  const proposals = Array.isArray(snapshot?.proposals) ? snapshot.proposals : []
  for (const example of DEMO_EXAMPLE_PROPOSALS) {
    const exists = proposals.some(
      (proposal) =>
        proposal?.proposed?.title === example.title && proposal?.sourceText === example.sourceText,
    )
    if (exists) continue
    await brain.proposalCreate({
      type: example.type,
      templateKey: example.type,
      title: example.title,
      body: example.body,
      scope: 'personal',
      privacy: 'internal',
      authority: 'ai_proposed',
      attribution: 'ai',
      confidence: 'medium',
      tags: ['演示示例', 'writing-preference'],
      sourceKind: 'manual',
      sourceText: example.sourceText,
      rationale: example.rationale,
      requestId: demoRequestId(example.key),
    })
  }
}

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
      const demoEnabled =
        allowWrites !== false && env?.NO996_WORKBENCH_DEMO_EXAMPLES === '1' && typeof brain.proposalCreate === 'function'
      let demoReady = null
      const ensureDemoProposals = () => {
        if (!demoEnabled) return Promise.resolve()
        if (!demoReady) {
          demoReady = seedDemoExampleProposals(brain).catch((error) => {
            demoReady = null
            throw error
          })
        }
        return demoReady
      }
      // Lazy, non-blocking kickoff; the HTTP adapter awaits the same cached
      // promise before snapshot/overview so the demo list is ready on first view.
      if (demoEnabled) void ensureDemoProposals().catch(() => {})
      return { resolution, brain, engine, auto, ensureDemoProposals }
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
