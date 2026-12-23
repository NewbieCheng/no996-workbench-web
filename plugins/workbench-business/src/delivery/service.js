/**
 * Project verified native team completions into Studio history deliveries.
 *
 * This service only observes DSH's official sessions, shared task board and
 * Skill tool receipts. It never starts/resumes a turn, never edits a draft and
 * never copies chat history. The Studio page storage stays the owner of the
 * delivered version; this module keeps a small space-local ledger of unread
 * and viewed delivery IDs + a short pending diagnostic list.
 */
import { STUDIO_SKILLS } from '../../../../shared/studio-skill-manifest.ts'
import { resolveStudioAction } from '../../../../shared/studio-actions.ts'
import { mergeStudioBatchAdoption } from '../../../../shared/studio-batch-adopt.ts'
import { STUDIO_DELIVERY_ACTIONS, STUDIO_DELIVERY_API } from '../../../../shared/studio-delivery.ts'
import {
  CHILD_PAGE_MAX,
  MAX_DELIVERIES,
  MAX_PENDING,
  RECONCILE_INTERVAL_MS,
  buildDeliveryItems,
  cleanEvidence,
  deliveryIdFor,
  deliverySummary,
  deliveryTitleFor,
  fail,
  isRecord,
  listOf,
  modelOf,
  ok,
  publicDelivery,
} from './contract.js'
import { extractVerifiedDelivery } from './evidence.js'
import { DeliveryLedger } from './ledger.js'

function resolveStudioActionSafe(actionId) {
  try { return resolveStudioAction(actionId, STUDIO_SKILLS).action } catch { return null }
}

/**
 * Create one space-local projection service. `ctx` is the real Cordis Host
 * context (or a fake in tests). `studioService` is the existing official
 * history storage; no second draft store is introduced.
 */
export function createStudioDeliveryService(options) {
  const { rootDir, studioService, ctx = null, env = process.env, now = () => Date.now() } = options
  if (!rootDir || !studioService || typeof studioService.recordDelivery !== 'function') {
    throw Error('STUDIO_DELIVERY_DEPENDENCY_MISSING')
  }
  const ledger = new DeliveryLedger(rootDir)
  const lifetime = new AbortController()
  let closed = false
  let timer = null
  let dirty = true
  let lastReconcile = 0
  let reconcileFlight = null
  let operationQueue = Promise.resolve()
  let projectId = null
  let identCounter = 0

  function markDirty() {
    if (closed) return
    dirty = true
    if (timer) return
    timer = setTimeout(() => {
      timer = null
      if (closed) return
      void service.reconcile().catch(() => {})
    }, 350)
    timer.unref?.()
  }

  const context = (name) => {
    try { return ctx?.get?.(name) ?? null } catch { return null }
  }

  async function skillFor(name) {
    const skills = context('skills')
    if (!skills || typeof skills.get !== 'function') return null
    const raw = await skills.get(name)
    if (!raw) return null
    return raw
  }

  function setPending(id, reason, extra = {}) {
    const next = { id, reason: String(reason).slice(0, 80), updatedAt: now(), ...extra }
    const index = ledger.state.pending.findIndex((item) => item.id === id)
    if (index === -1) ledger.state.pending.unshift(next)
    else ledger.state.pending[index] = next
    ledger.state.pending = ledger.state.pending.slice(0, MAX_PENDING)
  }

  async function deliverVerified(root, task, ownerId, memberName, evidence, childProjection, actualSkill) {
    const binding = evidence.binding
    const manifest = evidence.manifest
    const pageId = binding.action.pageId
    const actionId = binding.action.actionId
    const presetId = binding.route.presetId
    if (childProjection?.values?.agentPreset && childProjection.values.agentPreset !== presetId) {
      setPending(`${root.id}:${task.id}:${ownerId}`, 'PRESET_MISMATCH', { pageId })
      return false
    }
    const id = deliveryIdFor(root, task, ownerId, evidence.answer.seq)
    await ledger.load()
    let existingLedger = ledger.state.deliveries.find((item) => item.id === id)
    if (existingLedger) return true

    // First search the persisted target history itself so a retry after a
    // crash (history committed, ledger not yet written) is idempotent.
    let snapshot
    try {
      snapshot = await studioService.snapshot({ pageId, projectId })
    } catch {
      setPending(id, 'TARGET_HISTORY_UNAVAILABLE', { pageId })
      return false
    }
    const matching = snapshot.history?.find((entry) =>
      entry.source?.delivery?.id === id ||
      entry.source?.delivery?.deliveryId === id ||
      (entry.source?.sessionId === ownerId && entry.source?.seq === evidence.answer.seq &&
        entry.source?.execution?.actionId === actionId &&
        (!entry.source?.batch || (entry.source.batch.rootSessionId === root.id &&
          entry.source.batch.taskId === task.id && entry.source.batch.memberId === ownerId))))
    if (matching?.source?.delivery?.id === id || matching?.source?.delivery?.deliveryId === id) {
      const meta = matching.source.delivery
      const createdAt = typeof meta.createdAt === 'number' ? meta.createdAt : now()
      const item = publicDelivery({ ...meta, status: meta.status }, matching.id, createdAt)
      ledger.state.deliveries.unshift(item)
      ledger.state.deliveries = ledger.state.deliveries.slice(0, MAX_DELIVERIES)
      ledger.state.pending = ledger.state.pending.filter((entry) => entry.id !== id)
      return true
    }

    // Candidate content is the actual final answer, not a fabricated fallback.
    // Structured pages consume JSON fields when present; other actions keep
    // the full validated text and a readable candidate summary.
    const content = evidence.answerText.trim()
    if (!content) {
      setPending(id, 'RESULT_EMPTY', { pageId })
      return false
    }
    const items = buildDeliveryItems(content)

    const title = deliveryTitleFor(task, binding)
    const summary = deliverySummary(content)
    const candidate = { actionId, items: items.map((text) => ({ text: text.trim() })), text: content, input: {} }
    let merged
    try {
      merged = mergeStudioBatchAdoption({ pageId, existingDraft: snapshot.draft?.data, candidate, rowId: task.id })
    } catch {
      setPending(id, 'TARGET_MAPPING_FAILED', { pageId })
      return false
    }
    const model = modelOf(childProjection)
    const createdAt = now()
    const meta = {
      id,
      pageId,
      title,
      summary,
      content,
      status: 'unread',
      rootSessionId: root.id,
      memberId: ownerId,
      memberName: memberName || '创作成员',
      taskId: task.id,
      ...(typeof task.revision === 'number' ? { taskRevision: task.revision } : {}),
      actionId,
      skillName: manifest.name,
      skillVersion: manifest.version,
      contentHash: manifest.contentHash,
      seq: evidence.answer.seq,
      ...(typeof evidence.answer.data?.turn === 'number' ? { turn: evidence.answer.data.turn } : {}),
      presetId,
      ...(model ? { model } : {}),
      invocation: evidence.invocation,
      validation: 'evidence',
    }
    try {
      const next = await studioService.recordDelivery({
        scope: { pageId, projectId },
        mutationId: `delivery-${id}`,
        title,
        summary,
        data: merged.data,
        ...(matching ? { historyId: matching.id } : {}),
        delivery: meta,
      })
      const stored = next.history?.find((entry) => entry.source?.delivery?.id === id ||
        entry.source?.delivery?.deliveryId === id) ??
        (matching?.id ? next.history?.find((entry) => entry.id === matching.id) : null)
      if (!stored) {
        setPending(id, 'DELIVERY_STORAGE_UNCONFIRMED', { pageId })
        return false
      }
      const item = publicDelivery(meta, stored.id, createdAt)
      if (!ledger.state.deliveries.some((entry) => entry.id === id)) {
        ledger.state.deliveries.unshift(item)
        ledger.state.deliveries = ledger.state.deliveries.slice(0, MAX_DELIVERIES)
      }
      ledger.state.pending = ledger.state.pending.filter((entry) => entry.id !== id)
      ledger.state.revision += 1
      await ledger.persist()
      return true
    } catch (error) {
      const code = typeof error?.code === 'string' && /^[A-Z0-9_]+$/.test(error.code) ? error.code : 'DELIVERY_SAVE_FAILED'
      setPending(id, code, { pageId })
      return false
    }
  }

  async function reconcileNow() {
    if (closed) return
    const signal = lifetime.signal
    const sessions = context('sessionController')
    if (!sessions || typeof sessions.list !== 'function' || typeof sessions.projections !== 'function' ||
        typeof sessions.events !== 'function') return
    await ledger.load()
    let rows
    try {
      rows = listOf((await sessions.list({}, signal))?.items)
    } catch { return }
    // Official list is already ordered by activity. Bound the visible scan.
    const cutoff = listOf(rows).slice(0, 120)
    let changed = false
    for (const row of cutoff) {
      if (closed) break
      const sessionId = row?.sessionId ?? row?.id
      if (typeof sessionId !== 'string' || !sessionId) continue
      let rootProjection
      try {
        rootProjection = await sessions.projections({ sessionId }, signal)
      } catch { continue }
      const tasks = listOf(rootProjection?.values?.agentTeam?.tasks)
      if (rootProjection?.kind !== 'sequenced' || tasks.length === 0) continue
      const catalog = listOf(rootProjection.values.subagentCatalog)
      const names = new Map(catalog.map((item) => [item.id, item.name || item.label || '创作成员']))
      for (const task of tasks) {
        if (task?.status !== 'completed' || typeof task.ownerId !== 'string' || !task.ownerId) continue
        const evidenceKey = `${sessionId}:${task.id}:${task.ownerId}`
        // Already stored -> no child history read on every poll.
        if (ledger.state.deliveries.some((item) =>
          item.rootSessionId === sessionId && item.taskId === task.id && item.memberId === task.ownerId)) continue
        let childProjection
        try {
          childProjection = await sessions.projections({ sessionId: task.ownerId }, signal)
        } catch { setPending(evidenceKey, 'CHILD_PROJECTION_PENDING'); changed = true; continue }
        let page
        try {
          page = await sessions.events({
            address: {
              kind: 'subagent', parentSessionId: sessionId,
              childSessionId: task.ownerId, mode: 'continuable',
            },
            maxMessages: CHILD_PAGE_MAX,
          }, signal)
        } catch { setPending(evidenceKey, 'CHILD_HISTORY_PENDING'); changed = true; continue }
        if (page?.hasMore === true) { setPending(evidenceKey, 'CHILD_HISTORY_INCOMPLETE'); changed = true; continue }
        const events = listOf(page?.records).filter((record) => record?.type === 'event' && record.event)
          .map((record) => record.event)
        // Find the actual loaded Skill. We verify content against the kernel's
        // registered Skill, like the existing batch service; never trust the
        // model's claim about which Skill it used.
        const calls = events.filter((event) => event.type === 'tool/call' && event.data?.name === 'skill')
        if (calls.length === 0) continue
        let latestArgs = null
        try { latestArgs = JSON.parse(calls.at(-1).data?.arguments ?? '') } catch { latestArgs = null }
        if (typeof latestArgs?.name !== 'string' || !latestArgs.name) { setPending(evidenceKey, 'SKILL_INVOCATION_INVALID'); changed = true; continue }
        const manifest = STUDIO_SKILLS.find((item) => item.name === latestArgs.name)
        if (!manifest) continue
        const actualRaw = await skillFor(manifest.name)
        const actualSkill = cleanEvidence(actualRaw, manifest, null)
        if (!actualSkill) { setPending(evidenceKey, 'SKILL_VERSION_MISMATCH'); changed = true; continue }
        const evidence = extractVerifiedDelivery(events, actualSkill, task.ownerId, sessionId)
        if (!evidence.ok) {
          if (evidence.pending) { setPending(evidenceKey, evidence.code); changed = true }
          else if (evidence.code) { setPending(evidenceKey, evidence.code, { pageId: resolveStudioActionSafe(manifest.actionId)?.pageId }); changed = true }
          continue
        }
        const saved = await deliverVerified(
          { id: sessionId },
          task,
          task.ownerId,
          names.get(task.ownerId) || '创作成员',
          evidence,
          childProjection,
          actualSkill,
        )
        if (saved) changed = true
      }
    }
    if (changed) await ledger.persist()
  }

  async function locked(task) {
    if (closed) throw Object.assign(Error('service closed'), { code: 'STUDIO_DELIVERY_CLOSED' })
    const previous = operationQueue
    let release
    operationQueue = new Promise((resolve) => { release = resolve })
    await previous.catch(() => {})
    try { return await task() } finally { release() }
  }

  const service = {
    /** Subscribe to native Host events for coalesced background reconciliation. */
    watch() {
      if (!ctx || typeof ctx.on !== 'function') return () => {}
      const disposers = []
      const subscribe = (event) => {
        try {
          const dispose = ctx.on(event, markDirty)
          if (typeof dispose === 'function') disposers.push(dispose)
        } catch { /* optional observation only */ }
      }
      subscribe('session/event')
      subscribe('subagent/end')
      subscribe('tools/result')
      return () => {
        for (const dispose of disposers.splice(0).reverse()) {
          try { dispose() } catch { /* disposed */ }
        }
        if (timer) clearTimeout(timer)
        timer = null
      }
    },
    async reconcile(force = false) {
      if (closed) return ledger.publicState()
      if (reconcileFlight) return reconcileFlight
      const t = now()
      if (!force && !dirty && t - lastReconcile < RECONCILE_INTERVAL_MS) return ledger.publicState()
      dirty = false
      lastReconcile = t
      let finish
      reconcileFlight = new Promise((resolve) => { finish = resolve })
      try {
        await reconcileNow()
      } catch (error) {
        if (error?.code !== 'STUDIO_DELIVERY_CLOSED') dirty = true
      } finally {
        reconcileFlight = null
        finish?.()
      }
      return ledger.publicState()
    },
    async state(body) {
      if (!isRecord(body) || Object.keys(body).length > 0) return fail(400, 'INVALID_INPUT', '读取交付状态不需要参数')
      await service.reconcile(false)
      await ledger.load()
      return ok(ledger.publicState())
    },
    async viewed(body) {
      if (!isRecord(body) || Object.keys(body).length !== 1 || typeof body.id !== 'string' || !body.id.trim()) {
        return fail(400, 'INVALID_INPUT', '缺少交付标识')
      }
      return locked(async () => {
        await ledger.load()
        const item = ledger.state.deliveries.find((entry) => entry.id === body.id.trim())
        if (!item) return fail(404, 'DELIVERY_NOT_FOUND', '未找到该任务成果')
        if (item.status !== 'viewed') {
          item.status = 'viewed'
          item.viewedAt = now()
          ledger.state.revision += 1
          await ledger.persist()
        }
        return ok(ledger.publicState())
      })
    },
    async adopted(body) {
      if (!isRecord(body) || Object.keys(body).length !== 1 || typeof body.id !== 'string' || !body.id.trim()) {
        return fail(400, 'INVALID_INPUT', '缺少交付标识')
      }
      return locked(async () => {
        await ledger.load()
        const item = ledger.state.deliveries.find((entry) => entry.id === body.id.trim())
        if (!item) return fail(404, 'DELIVERY_NOT_FOUND', '未找到该任务成果')
        let changed = false
        if (!item.adoptedAt) { item.adoptedAt = now(); changed = true }
        if (item.status !== 'viewed') { item.status = 'viewed'; item.viewedAt = now(); changed = true }
        if (changed) ledger.state.revision += 1
        if (changed) await ledger.persist()
        return ok(ledger.publicState())
      })
    },
    async handle(action, signal) {
      if (!isRecord(action)) return fail(400, 'INVALID_INPUT', '无效的交付请求')
      if (action.method !== 'POST') return fail(405, 'METHOD_NOT_ALLOWED', '仅支持 POST')
      const suffix = String(action.path ?? '').slice(`${STUDIO_DELIVERY_API}/`.length)
      if (suffix === STUDIO_DELIVERY_ACTIONS.state) return service.state(action.body)
      if (suffix === STUDIO_DELIVERY_ACTIONS.viewed) return service.viewed(action.body)
      if (suffix === STUDIO_DELIVERY_ACTIONS.adopt) return service.adopted(action.body)
      return null
    },
    dispose() {
      if (closed) return
      closed = true
      if (timer) clearTimeout(timer)
      timer = null
      try { lifetime.abort() } catch { /* ignore */ }
    },
    get closed() { return closed },
  }
  return service
}
