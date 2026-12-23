/**
 * Native turn bridge for auto-memory: claims user turns for recall, observes
 * carried context and tool evidence, completes turns, assembles the memory
 * context block and withdraws stale runtime-context snapshots on resume.
 *
 * It never runs its own scheduler; every call goes through the official DSH
 * hooks wired in `host.js` and the existing `createMemoryAutomation` service.
 * Session/scope derivation is isolated here so permissions and knowledge
 * isolation stay identical to the previous in-file implementation.
 */
import { randomUUID } from 'node:crypto'
import {
  MEMORY_CONTEXT_NAME,
  MEMORY_CONTEXT_OPEN,
  isSubagentSession,
  runtimeContextSection,
  textOfMessage,
  toolResultProjection,
  turnEndKind,
} from '../native.js'

/**
 * Derive the effective memory scope, knowledge search scope and skip reason
 * from the session's memory binding and knowledge binding. Pure; never widens
 * a mismatched project scope and never falls back to the whole library.
 */
export function deriveKnowledgeScope({ memoryScope, kbBinding, sessionId, turn } = {}) {
  const scope = memoryScope && typeof memoryScope === 'object' ? memoryScope : {}
  const reasonOf = (fallback) =>
    typeof kbBinding?.reason === 'string' && kbBinding.reason.trim()
      ? kbBinding.reason.trim().slice(0, 200)
      : fallback
  if (!kbBinding || kbBinding.available === false) {
    return { adoptProjectId: null, knowledgeScope: null, knowledgeSkipReason: reasonOf('BINDING_UNAVAILABLE') }
  }
  if (kbBinding.enabled === false) {
    return { adoptProjectId: null, knowledgeScope: null, knowledgeSkipReason: reasonOf('SESSION_DISABLED') }
  }
  const kbProjectId =
    typeof kbBinding.projectId === 'string' && kbBinding.projectId.trim() ? kbBinding.projectId.trim() : null
  const pinned = Array.isArray(kbBinding.pinned)
    ? [...new Set(kbBinding.pinned.filter((rel) => typeof rel === 'string' && rel.trim()).map((rel) => rel.trim()))]
    : []
  const memoryProjectId =
    typeof scope.projectId === 'string' && scope.projectId.trim() ? scope.projectId.trim() : null
  if (memoryProjectId && kbProjectId && memoryProjectId !== kbProjectId) {
    return { adoptProjectId: null, knowledgeScope: null, knowledgeSkipReason: 'SCOPE_MISMATCH' }
  }
  const nextKnowledgeScope = {}
  const effectiveProjectId = memoryProjectId ?? kbProjectId
  if (effectiveProjectId) nextKnowledgeScope.projectId = effectiveProjectId
  if (pinned.length > 0) nextKnowledgeScope.rels = pinned
  const kbLibraryId =
    typeof kbBinding.libraryId === 'string' && kbBinding.libraryId.trim() ? kbBinding.libraryId.trim() : null
  if (kbLibraryId) {
    nextKnowledgeScope.libraryId = kbLibraryId
    nextKnowledgeScope.sessionId = sessionId
    const turnNumber = typeof turn === 'number' ? turn : turn?.turn
    if (typeof turnNumber === 'number') nextKnowledgeScope.turn = turnNumber
  }
  return {
    adoptProjectId: kbProjectId && !memoryProjectId ? kbProjectId : null,
    knowledgeScope: Object.keys(nextKnowledgeScope).length > 0 ? nextKnowledgeScope : null,
    knowledgeSkipReason: null,
  }
}

/**
 * Official Session surface replacement: remove only the runtime-context
 * snapshot that carried this plugin's memory block. The next assembly
 * rebuilds fresh built-in + memory contexts, so paused/disabled turns no
 * longer receive stale memory through the request history.
 */
export function scheduleWithdrawSnapshot(session, seq) {
  const timer = setTimeout(() => {
    try {
      const nodes = session?.surface?.nodes
      if (!Array.isArray(nodes) || !nodes.includes(seq)) return
      if (typeof session.append !== 'function') return
      session.append(
        'user/message',
        {
          id: randomUUID(),
          role: 'user',
          content: [{ type: 'text', text: '[工作台已撤回上轮的自动记忆上下文；仅以当前轮新快照为准。]' }],
          source: { kind: 'runtime-context', form: 'recall' },
        },
        { surfaceOp: { op: 'replace', startSeq: seq, endSeq: seq }, sourceEventSeqs: [seq] },
      )
    } catch {
      // Host versions without surface replacement keep fail-open behaviour;
      // the memory block is never injected again in paused/disabled turns.
    }
  }, 0)
  timer.unref?.()
}

/**
 * Repair-on-resume: withdraw any still-live memory runtime-context snapshot.
 * Best effort; unusual session stores fail open and are never modified.
 */
export function retireExistingMemorySnapshots(session) {
  try {
    const nodes = session?.surface?.nodes
    if (!Array.isArray(nodes) || typeof session.snapshotEvents !== 'function') return
    const events = session.snapshotEvents() ?? []
    for (const event of events) {
      if (event?.type !== 'user/message' || !nodes.includes(event.seq)) continue
      const section = runtimeContextSection(event.data, MEMORY_CONTEXT_NAME)
      if (section && section.includes(MEMORY_CONTEXT_OPEN)) scheduleWithdrawSnapshot(session, event.seq)
    }
  } catch {
    // Repair-on-resume is best-effort; fail open for unusual session stores.
  }
}

/**
 * Build the per-apply bridge. `withRuntime` leases the current runtime,
 * `knowledgeProvider` resolves the wrapped knowledge service, and the
 * workspace/space getters mirror the original Host hook arguments.
 */
export function createNativeBridge({ withRuntime, knowledgeProvider, getWorkspaceRoot, getSpaceId }) {
  const claims = new Map()
  const calls = new Map()
  const assistantTexts = new Map()
  const toolResults = new Map()
  const carriedSeqs = new Map()

  function fire(promise) {
    Promise.resolve(promise).catch(() => undefined)
  }

  function clear() {
    claims.clear()
    calls.clear()
    assistantTexts.clear()
    toolResults.clear()
    carriedSeqs.clear()
  }

  function prepareClaim(agent, message, turn) {
    const session = agent?.session
    if (!session || isSubagentSession(session) || !message || message.source?.kind !== 'user') return
    const sessionId = String(session.id)
    const userText = textOfMessage(message).slice(0, 8000)
    if (!userText.trim()) return
    const userMessageId = String(message.id ?? `${turn}:${message.seq ?? 'message'}`)
    const workspaceDir = getWorkspaceRoot(session)
    const pending = withRuntime(async (runtime) => {
      let binding = null
      try {
        binding = await runtime.engine.getBinding(sessionId)
      } catch {
        binding = null
      }
      const scope = { ...(binding?.scope ?? {}) }
      let knowledgeScope = null
      let knowledgeSkipReason = null
      try {
        const kb = knowledgeProvider()
        if (kb) {
          let kbBinding = null
          try {
            kbBinding = await kb.getSessionBinding(sessionId)
          } catch {
            kbBinding = { projectId: null, pinned: [], available: false, reason: 'BINDING_UNAVAILABLE' }
          }
          const derived = deriveKnowledgeScope({ memoryScope: scope, kbBinding, sessionId, turn })
          if (derived.adoptProjectId) scope.projectId = derived.adoptProjectId
          knowledgeScope = derived.knowledgeScope
          knowledgeSkipReason = derived.knowledgeSkipReason
        }
      } catch {
        knowledgeSkipReason = knowledgeSkipReason ?? 'BINDING_UNAVAILABLE'
      }
      const result = await runtime.auto.beginClaim({
        sessionId,
        turn,
        userMessageId,
        spaceId: getSpaceId(),
        workspaceDir,
        binding: scope,
        ...(knowledgeScope ? { knowledgeScope } : {}),
        ...(knowledgeSkipReason ? { knowledgeSkipReason } : {}),
        text: userText,
        isSubagent: false,
        isReplay: false,
      })
      return {
        ...result,
        binding: scope,
        ...(knowledgeScope ? { knowledgeScope } : {}),
        ...(knowledgeSkipReason ? { knowledgeSkipReason } : {}),
      }
    })
    const record = { sessionId, turn, userMessageId, userText, pending, admitted: false }
    claims.set(sessionId, record)
    calls.delete(sessionId)
    assistantTexts.delete(sessionId)
    toolResults.delete(sessionId)
    carriedSeqs.delete(sessionId)
    fire(
      pending.then((result) => {
        if (!result) return
        record.admitted = result.admitted !== false
        record.paused = Boolean(result.paused)
      }),
    )
  }

  function observeSessionEvent(session, event) {
    if (!session || !event || isSubagentSession(session)) return
    const sessionId = String(session.id)
    const type = event.type
    if (type === 'assistant/message') {
      const text = textOfMessage(event.data?.message)
      if (text) assistantTexts.set(sessionId, text)
      const blocks = event.data?.message?.content
      if (Array.isArray(blocks)) {
        let sessionCalls = calls.get(sessionId)
        if (!sessionCalls) {
          sessionCalls = new Map()
          calls.set(sessionId, sessionCalls)
        }
        for (const block of blocks) {
          if (block?.type === 'tool-call' && block.id) {
            sessionCalls.set(String(block.id), { name: String(block.name ?? 'unknown'), arguments: block.arguments })
          }
        }
      }
      return
    }
    if (type === 'tool/call') {
      let sessionCalls = calls.get(sessionId)
      if (!sessionCalls) {
        sessionCalls = new Map()
        calls.set(sessionId, sessionCalls)
      }
      if (event.data?.callId) {
        sessionCalls.set(String(event.data.callId), { name: String(event.data.name ?? 'unknown'), arguments: event.data.arguments })
      }
      return
    }
    if (type === 'tool/result') {
      const projection = toolResultProjection(event, calls.get(sessionId) ?? new Map())
      if (projection) {
        const list = toolResults.get(sessionId) ?? []
        list.push(projection)
        toolResults.set(sessionId, list)
      }
      return
    }
    if (type === 'user/message') {
      const section = runtimeContextSection(event.data, MEMORY_CONTEXT_NAME)
      if (!section) return
      const seq = String(event.seq ?? '')
      if (carriedSeqs.get(sessionId) === seq) return
      carriedSeqs.set(sessionId, seq)
      const claim = claims.get(sessionId)
      if (!claim) return
      claim.snapshotSeq = event.seq
      fire(
        claim.pending.then((result) => {
          if (!result?.turnKey) return
          return withRuntime((runtime) =>
            runtime.auto.markCarried({ turnKey: result.turnKey, sessionId, runtimeContextText: section }),
          )
        }),
      )
      return
    }
    if (type === 'turn/end') {
      const claim = claims.get(sessionId)
      if (!claim || claim.turn !== event.data?.turn) return
      claims.delete(sessionId)
      if (Number.isInteger(claim.snapshotSeq)) scheduleWithdrawSnapshot(session, claim.snapshotSeq)
      const reasonKind = turnEndKind(event.data?.reason)
      const assistantText = assistantTexts.get(sessionId) ?? ''
      const results = toolResults.get(sessionId) ?? []
      fire(
        claim.pending.then((result) => {
          if (!result?.turnKey) return
          return withRuntime((runtime) =>
            runtime.auto.completeTurn({
              turnKey: result.turnKey,
              sessionId,
              turn: claim.turn,
              reasonKind,
              userText: claim.userText,
              assistantText,
              toolResults: results.map((row) => ({
                ...row,
                attachments: row.attachments ?? [],
              })),
            }),
          )
        }),
      )
    }
  }

  async function assembleNative(session, assembly) {
    const sessionId = String(session.id)
    const claim = claims.get(sessionId)
    if (!claim) return assembly
    const result = await claim.pending
    if (!result?.turnKey || result.paused || result.admitted === false) return assembly
    const recalled = await withRuntime((runtime) =>
      runtime.auto.assemble({
        turnKey: result.turnKey,
        sessionId,
        text: claim.userText,
        binding: result.binding ?? {},
      }),
    )
    if (!recalled || !recalled.block) return assembly
    const contexts = Array.isArray(assembly?.contexts) ? assembly.contexts : null
    if (!contexts) return assembly
    const existing = contexts.find((entry) => entry && entry.name === MEMORY_CONTEXT_NAME)
    if (existing) {
      existing.text = recalled.block
      existing.interpolate = false
    } else {
      contexts.push({ name: MEMORY_CONTEXT_NAME, text: recalled.block, interpolate: false })
    }
    return assembly
  }

  return { prepareClaim, observeSessionEvent, assembleNative, clear }
}
