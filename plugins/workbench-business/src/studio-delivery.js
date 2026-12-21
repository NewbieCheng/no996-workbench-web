/**
 * Project verified native team completions into Studio history deliveries.
 *
 * This service only observes DSH's official sessions, shared task board and
 * Skill tool receipts. It never starts/resumes a turn, never edits a draft and
 * never copies chat history. The Studio page storage stays the owner of the
 * delivered version; this module keeps a small space-local ledger of unread
 * and viewed delivery IDs + a short pending diagnostic list.
 */
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, open, readFile, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { STUDIO_SKILLS } from '../../../shared/studio-skill-manifest.ts'
import { resolveStudioAction } from '../../../shared/studio-actions.ts'
import { mergeStudioBatchAdoption } from '../../../shared/studio-batch-adopt.ts'
import {
  STUDIO_DELIVERY_ACTIONS,
  STUDIO_DELIVERY_API,
  studioDeliveryPageLabel,
  unreadCountsByPage,
} from '../../../shared/studio-delivery.ts'

const MAX_DELIVERIES = 500
const MAX_PENDING = 30
const RECEIPT_LIMIT = 500
const CHILD_PAGE_MAX = 400
const RECONCILE_INTERVAL_MS = 1800 // read-only coalescing while a client polls
const MAX_CONTENT = 48000

const ok = (data) => ({ status: 200, body: { ok: true, data } })
const fail = (status, code, message) => ({
  status,
  body: { ok: false, error: { code, message, action: 'review' } },
})

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function sha256(text) {
  return createHash('sha256').update(text).digest('hex')
}

function textOf(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content
    .filter((part) => part && part.type === 'text' && typeof part.text === 'string')
    .map((part) => part.text)
    .join('')
}

function modelOf(projection) {
  const selection = projection?.values?.modelSelection
  const used = selection?.lastUsed ?? selection?.next ?? null
  return used?.provider && used?.model ? { provider: String(used.provider), model: String(used.model) } : null
}

function listOf(value) {
  return Array.isArray(value) ? value : []
}

/**
 * Read one child's committed history. Success requires a successful `skill`
 * tool call whose actual loaded instruction body matches the pinned current
 * manifest, followed by a non-empty final model answer from a later sequence.
 * Ordinary subagent completion or a plain text reply is not enough.
 */
function extractVerifiedDelivery(events, actualSkill, ownerId, rootId) {
  const sorted = events
    .filter((event) => isRecord(event) && typeof event.seq === 'number')
    .sort((a, b) => a.seq - b.seq)
  const results = new Map(
    sorted
      .filter((event) => event.type === 'tool/result')
      .map((event) => [event.data?.message?.toolCallId, event]),
  )
  const answers = sorted.filter((event) =>
    event.type === 'assistant/message' && event.data?.message?.source?.kind === 'model')
  const answer = answers.at(-1)
  if (!answer) return { pending: true, code: 'RESULT_PENDING' }
  const answerText = textOf(answer.data?.message?.content).trim()
  if (!answerText) {
    const failed = answers.some((event) => event.seq === answer.seq && event.data?.message?.error)
    return failed || Array.isArray(answer.data?.message?.content) ? { code: 'RESULT_EMPTY' } : { pending: true, code: 'RESULT_PENDING' }
  }

  const calls = sorted.filter((event) => event.type === 'tool/call' && event.data?.name === 'skill')
  if (calls.length === 0) return { code: 'SKILL_NOT_INVOKED' }
  // A specialist may inspect/load one Skill; choose the latest complete call
  // for THIS member. Never reuse a sibling's call or a non-skill text answer.
  const call = calls.at(-1)
  const result = results.get(call.data?.callId)
  if (!result || result.seq <= call.seq) return { code: 'SKILL_NOT_INVOKED' }
  if (result.data?.message?.isError === true) return { code: 'SKILL_INVOCATION_FAILED' }
  let args
  try { args = JSON.parse(call.data?.arguments ?? '') } catch { args = null }
  if (typeof args?.name !== 'string' || !args.name) return { code: 'SKILL_INVOCATION_INVALID' }
  const resultText = textOf(result.data?.message?.content)
  if (!actualSkill?.content || !resultText.includes(actualSkill.content)) {
    return { code: 'SKILL_VERSION_MISMATCH' }
  }
  if (answer.seq <= result.seq) return { pending: true, code: 'RESULT_PENDING' }

  const manifests = STUDIO_SKILLS.filter((item) => item.name === args.name)
  if (manifests.length !== 1) return { code: 'SKILL_INVOCATION_MISMATCH' }
  const manifest = manifests[0]
  let binding
  try {
    binding = resolveStudioAction(manifest.actionId, STUDIO_SKILLS)
  } catch {
    return { code: 'SKILL_ROUTE_MISMATCH' }
  }
  if (binding.skill.name !== actualSkill.name) return { code: 'SKILL_INVOCATION_MISMATCH' }
  return {
    ok: true,
    answer,
    answerText: answerText.slice(0, MAX_CONTENT),
    call,
    result,
    binding,
    manifest,
    invocation: {
      mode: 'tool',
      sourceKind: 'tool/result',
      toolCallId: typeof call.data?.callId === 'string' ? call.data.callId : null,
      resultSeq: result.seq,
      callSeq: call.seq,
    },
  }
}

class DeliveryLedger {
  constructor(rootDir) {
    this.rootDir = rootDir
    this.file = join(rootDir, 'studio-deliveries', 'state.json')
    this.state = { version: 1, revision: 0, deliveries: [], pending: [] }
    this.loaded = false
    this.queue = Promise.resolve()
  }

  async load() {
    if (this.loaded) return this.state
    try {
      const raw = await readFile(this.file, 'utf8')
      const parsed = JSON.parse(raw)
      if (!isRecord(parsed) || parsed.version !== 1 || !Array.isArray(parsed.deliveries)) throw Error('shape')
      this.state = {
        version: 1,
        revision: Number.isSafeInteger(parsed.revision) && parsed.revision >= 0 ? parsed.revision : 0,
        deliveries: parsed.deliveries.filter((item) => isRecord(item) && typeof item.id === 'string').slice(0, MAX_DELIVERIES),
        pending: Array.isArray(parsed.pending) ? parsed.pending.filter(isRecord).slice(0, MAX_PENDING) : [],
      }
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        // Do not fail startup on a damaged optional notification ledger; keep
        // ledger absent rather than fabricate deliveries. History still owns results.
        try { await rename(this.file, `${this.file}.corrupt-${Date.now()}`) } catch { /* ignore */ }
      }
      this.state = { version: 1, revision: 0, deliveries: [], pending: [] }
    }
    this.loaded = true
    return this.state
  }

  async persist() {
    const dir = join(this.rootDir, 'studio-deliveries')
    await mkdir(dir, { recursive: true })
    await this.queue
    this.queue = this.queue.then(async () => {
      const temp = join(dir, `.state-${process.pid}-${Date.now()}-${randomUUID().slice(0, 8)}.tmp`)
      const handle = await open(temp, 'w')
      try {
        await handle.writeFile(JSON.stringify(this.state), 'utf8')
        await handle.sync()
      } finally {
        await handle.close()
      }
      try {
        await rename(temp, this.file)
      } catch (error) {
        await rm(temp, { force: true }).catch(() => {})
        throw error
      }
    })
    return this.queue
  }

  publicState() {
    return {
      revision: this.state.revision,
      deliveries: structuredClone(this.state.deliveries),
      unreadByPage: unreadCountsByPage(this.state.deliveries),
      ...(this.state.pending.length ? { pending: structuredClone(this.state.pending) } : {}),
    }
  }
}

function cleanEvidence(actualSkill, manifest, binding) {
  if (!isRecord(actualSkill) || typeof actualSkill.content !== 'string' || !actualSkill.content) return null
  const contentHash = sha256(actualSkill.content)
  // The delivered skill must be the pinned manifest, not a mismatched version.
  const current = STUDIO_SKILLS.find((item) => item.name === manifest.name)
  if (!current || current.version !== manifest.version || current.contentHash !== contentHash) return null
  return { ...actualSkill, name: manifest.name, version: current.version, contentHash, binding }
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

  function publicDelivery(meta, historyId, createdAt) {
    return {
      id: meta.id,
      pageId: meta.pageId,
      pageLabel: studioDeliveryPageLabel(meta.pageId),
      title: meta.title,
      summary: meta.summary,
      createdAt,
      status: meta.status === 'viewed' ? 'viewed' : 'unread',
      ...(meta.adoptedAt ? { adoptedAt: meta.adoptedAt } : {}),
      rootSessionId: meta.rootSessionId,
      memberId: meta.memberId,
      memberName: meta.memberName,
      taskId: meta.taskId,
      ...(typeof meta.taskRevision === 'number' ? { taskRevision: meta.taskRevision } : {}),
      actionId: meta.actionId,
      skillName: meta.skillName,
      skillVersion: meta.skillVersion,
      contentHash: meta.contentHash,
      seq: meta.seq,
      ...(typeof meta.turn === 'number' ? { turn: meta.turn } : {}),
      historyId,
    }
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
    const id = `dlv-${sha256(`${root.id}|${task.id}|${ownerId}|${evidence.answer.seq}`).slice(0, 32)}`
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
    let items = [content]
    try {
      const parsed = JSON.parse(content)
      if (Array.isArray(parsed)) {
        const list = parsed.filter((item) => typeof item === 'string' && item.trim())
        if (list.length) items = list
      } else if (isRecord(parsed)) {
        const list = Object.values(parsed).flatMap((value) =>
          Array.isArray(value) ? value : typeof value === 'string' ? [value] : [])
          .filter((item) => typeof item === 'string' && item.trim())
        if (list.length) items = list
      }
    } catch { /* readable text is valid for freeform specialists; no fake parsed data */ }

    const title = (typeof task.subject === 'string' && task.subject.trim()
      ? task.subject.trim() : binding.action.label).slice(0, 120)
    const summary = content.replace(/\s+/g, ' ').trim().slice(0, 180)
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

  function resolveStudioActionSafe(actionId) {
    try { return resolveStudioAction(actionId, STUDIO_SKILLS).action } catch { return null }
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
