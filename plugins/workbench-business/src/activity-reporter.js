/**
 * Host-side activity observer for the space lifecycle guard.
 *
 * It only reads official runtime services and observes public lifecycle events:
 * - agents.list() -> native running turns (including waiting for approval);
 * - jobs.events.subscribe({owners:'all'}) -> running/stopping background jobs;
 * - approval/request waterfall observer -> in-flight approval decisions.
 *
 * It never cancels work, answers approvals, changes permissions, or writes any
 * chat content. A missing source stays unavailable so the control plane sees
 * "unknown" and fails closed instead of reclaiming the Host.
 */
import { mkdirSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

function serviceOf(ctx, name) {
  try {
    const value = typeof ctx?.get === 'function' ? ctx.get(name) : undefined
    return value ?? ctx?.[name] ?? null
  } catch {
    return null
  }
}

function countOrNull(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : null
}

export function createHostActivityReporter(options) {
  const ctx = options.ctx
  const dir = options.activityDir
  const file = join(dir, 'space-activity.json')
  const now = options.now ?? (() => new Date())
  const intervalMs = Math.max(100, Math.floor(options.intervalMs ?? 1_000))
  const spaceId = options.spaceId
  const disposers = []
  let closed = false
  let timer = null

  const agents = serviceOf(ctx, 'agents')
  const nativeAvailable = !!agents && typeof agents.list === 'function'
  const jobs = serviceOf(ctx, 'jobs')
  const pluginJobs = new Map()
  let jobsSubscribed = false
  if (jobs && typeof jobs.events?.subscribe === 'function') {
    try {
      disposers.push(jobs.events.subscribe({ owners: 'all' }, (event) => {
        const job = event?.job
        if (!job || typeof job.id !== 'string') return
        if (event.type === 'settled' || event.type === 'removed') {
          pluginJobs.delete(job.id)
        } else if (event.type === 'registered' || event.type === 'progress' || event.type === 'stopping' || event.type === 'detached') {
          if (job.status === 'running' || job.status === 'stopping') pluginJobs.set(job.id, job.status)
          else pluginJobs.delete(job.id)
        }
      }))
      jobsSubscribed = true
    } catch {
      jobsSubscribed = false
    }
  }

  const pendingApprovals = new Map()
  let approvalsObserved = false
  if (typeof ctx?.on === 'function') {
    try {
      const dispose = ctx.on('approval/request', (request, next) => {
        const key = typeof request?.id === 'string' ? request.id : request
        pendingApprovals.set(key, true)
        let result
        try {
          result = next()
        } catch (error) {
          pendingApprovals.delete(key)
          throw error
        }
        return Promise.resolve(result).finally(() => { pendingApprovals.delete(key) })
      })
      if (typeof dispose === 'function') disposers.push(dispose)
      approvalsObserved = true
    } catch {
      approvalsObserved = false
    }
  }

  function snapshot() {
    let nativeRunning = null
    let liveAgents = []
    if (nativeAvailable) {
      try {
        const list = agents.list()
        if (Array.isArray(list)) {
          liveAgents = list
          nativeRunning = list.filter((agent) => {
            if (agent?.status === 'running') return true
            // Queued next-turn/step input is real pending work even while a
            // maintenance task leaves the public status at idle.
            return (agent?.inbox?.nextTurn?.length ?? 0) > 0 || (agent?.inbox?.nextStep?.length ?? 0) > 0
          }).length
        }
      } catch {
        nativeRunning = null
      }
    }
    const nativeOk = nativeRunning !== null
    let pluginRunning = pluginJobs.size
    let pluginOk = jobsSubscribed
    if (jobs && typeof jobs.list === 'function') {
      try {
        const live = new Map()
        const collect = (rows) => {
          if (!Array.isArray(rows)) throw new Error('JOB_LIST_INVALID')
          for (const job of rows) {
            if (job && typeof job.id === 'string' && (job.status === 'running' || job.status === 'stopping')) {
              live.set(job.id, job.status)
            }
          }
        }
        collect(jobs.list())
        for (const agent of liveAgents) {
          const caller = agent?.session?.id ?? agent?.sessionId ?? agent?.id
          if (typeof caller === 'string' && caller.length > 0) collect(jobs.list(caller))
        }
        pluginRunning = live.size
        pluginOk = true
      } catch {
        pluginOk = false
      }
    }
    const approvalsOk = approvalsObserved
    return {
      version: 1,
      spaceId,
      sampledAt: now().toISOString(),
      native: { available: nativeOk, running: nativeOk ? countOrNull(nativeRunning) : null },
      approvals: { available: approvalsOk, pending: approvalsOk ? countOrNull(pendingApprovals.size) : null },
      plugins: { available: pluginOk, running: pluginOk ? countOrNull(pluginRunning) : null },
    }
  }

  function write() {
    if (closed) return null
    const value = snapshot()
    try {
      mkdirSync(dir, { recursive: true, mode: 0o700 })
      const temp = join(dir, `.space-activity.${process.pid}.tmp`)
      writeFileSync(temp, `${JSON.stringify(value)}\n`, { encoding: 'utf8', mode: 0o600 })
      renameSync(temp, file)
    } catch {
      // The control plane will see the old snapshot age out and fail closed.
    }
    return value
  }

  write()
  timer = setInterval(write, intervalMs)
  timer.unref?.()

  return {
    snapshot,
    write,
    get file() { return file },
    close() {
      if (closed) return
      closed = true
      if (timer !== null) clearInterval(timer)
      timer = null
      pendingApprovals.clear()
      pluginJobs.clear()
      for (const dispose of disposers.reverse()) {
        try { dispose?.() } catch { /* already disposed */ }
      }
      disposers.length = 0
    },
  }
}
