/**
 * P3-13 成果核心：正式候选、通知状态、退回留痕与版本采纳。
 * 正式面只读 live 候选；版本存储注入，写入后回读匹配才标采纳。
 */
import { ORIGIN_LABELS, ResultHistoryError, failure, isRecord, nonNegativeInt, positiveInt, sha256Hex, trustedOrigin, type ActivityRecord, type AdoptResult, type AttemptBinding, type CandidateMutationResult, type CandidateRecord, type CandidateStatus, type EvidenceBundle, type FormalSummary, type FormalVersion, type FormalVersionStore, type HistoryListItem, type HistoryListResult, type IngestCandidateInput, type IngestCandidateResult, type LoadHistoryResult, type NormalizedHistoryRecord, type PagedResult, type ResultHistoryCore, type ResultHistoryCoreOptions, type ResultOrigin, type SaveFormalVersionInput, type YesterdayStats } from './result-history-model.ts'
import { verifyAttemptEvidence } from './result-history-evidence.ts'
import { cloneCandidate, compareListItems, historyDetailFromCandidate, historyDetailFromRecord, normalizeCandidateInput, normalizeHistoryRecord, originBadge } from './result-history-view.ts'

export function candidateIdFor(spaceId: string, attemptId: string, answerSeq: number): string { return `cand-${sha256Hex(`${spaceId}|${attemptId}|${answerSeq}`).slice(0, 32)}` }

function paged<T>(all: readonly T[], raw?: { readonly limit?: number; readonly offset?: number }): PagedResult<T> {
  const limit = Math.min(positiveInt(raw?.limit, 50, 'limit'), 500), offset = nonNegativeInt(raw?.offset, 'offset', 0)
  const items = all.slice(offset, offset + limit)
  return { items, total: all.length, limit, offset, truncated: offset + items.length < all.length }
}

/** 创建空间级成果历史核心：正式候选/通知/流水/昨日统计只读 live；三来源分区按 origin 隔离，同名同 ID 互不覆盖。 */
export function createResultHistoryCore(options: ResultHistoryCoreOptions): ResultHistoryCore {
  if (!isRecord(options)) throw new TypeError('createResultHistoryCore requires an options object')
  const spaceId = typeof options.spaceId === 'string' ? options.spaceId.trim() : ''
  if (!spaceId) throw new ResultHistoryError('INVALID_INPUT', 'spaceId 不能为空')
  const versions = options.versions
  if (!versions || typeof versions.current !== 'function' || typeof versions.saveVersion !== 'function' || typeof versions.readVersion !== 'function' || typeof versions.findByMutation !== 'function') {
    throw new TypeError('result history requires an injected FormalVersionStore')
  }
  const now = options.now ?? (() => Date.now())
  const maxCandidates = positiveInt(options.maxCandidates, 500, 'maxCandidates'), maxHistoryPerOrigin = positiveInt(options.maxHistoryPerOrigin, 500, 'maxHistoryPerOrigin')
  const partitions: Record<ResultOrigin, Map<string, NormalizedHistoryRecord>> = { live: new Map(), demo: new Map(), external: new Map() }
  const candidates = new Map<string, CandidateRecord>(), adoptionsByMutation = new Map<string, { candidateId: string; expectedRevision: number }>()

  const listItemFromHistory = (record: NormalizedHistoryRecord): HistoryListItem => ({
    id: record.id, origin: record.origin, originLabel: ORIGIN_LABELS[record.origin], badge: originBadge(record.origin),
    title: record.title, createdAt: record.createdAt, verified: false, readOnly: record.origin !== 'live',
  })
  const listItemFromCandidate = (candidate: CandidateRecord): HistoryListItem => ({
    id: candidate.id, origin: 'live', originLabel: ORIGIN_LABELS.live, badge: originBadge('live'),
    title: candidate.title, createdAt: candidate.createdAt, verified: true, readOnly: false,
  })
  const liveHistoryItems = (): HistoryListItem[] => {
    const byId = new Map<string, HistoryListItem>()
    for (const record of partitions.live.values()) byId.set(record.id, listItemFromHistory(record))
    for (const candidate of candidates.values()) byId.set(candidate.id, listItemFromCandidate(candidate))
    return [...byId.values()]
  }
  const sortedCandidates = (filter: (candidate: CandidateRecord) => boolean = () => true): CandidateRecord[] =>
    [...candidates.values()].filter(filter).sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id)).map(cloneCandidate)
  const unreadCandidates = (): CandidateRecord[] => sortedCandidates((c) => c.status === 'pending' && c.viewedAt === undefined)
  const reviewCandidates = (): CandidateRecord[] => sortedCandidates((c) => c.status === 'pending')

  function listActivity(): ActivityRecord[] {
    const events: ActivityRecord[] = []
    for (const candidate of candidates.values()) candidate.decisions.forEach((decision, index) => {
      events.push({
        id: `${candidate.id}:${decision.type}:${index}`, action: decision.type === 'created' ? 'candidate_created' : decision.type,
        candidateId: candidate.id, attemptId: candidate.attemptId, taskId: candidate.taskId, memberId: candidate.memberId, at: decision.at,
        ...(decision.reason ? { reason: decision.reason } : {}), ...(decision.versionId ? { versionId: decision.versionId } : {}),
        ...(typeof decision.revision === 'number' ? { revision: decision.revision } : {}),
      })
    })
    return events.sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))
  }
  function yesterdayStats(range: { readonly from: number; readonly to: number }): YesterdayStats {
    if (!isRecord(range) || typeof range.from !== 'number' || typeof range.to !== 'number' || !Number.isFinite(range.from) || !Number.isFinite(range.to) || range.from > range.to) {
      throw new ResultHistoryError('INVALID_INPUT', '昨日统计需要有效的左闭右开时间范围')
    }
    const from = range.from, to = range.to, all = [...candidates.values()], events = listActivity().filter((event) => event.at >= from && event.at < to)
    const count = (action: ActivityRecord['action']): number => events.filter((event) => event.action === action).length
    return {
      from, to, candidatesCreated: all.filter((c) => c.createdAt >= from && c.createdAt < to).length,
      viewed: count('viewed'), returned: count('returned'), adopted: count('adopted'), activityEvents: events.length,
      unread: all.filter((c) => c.status === 'pending' && c.viewedAt === undefined).length, reviewPending: all.filter((c) => c.status === 'pending').length,
    }
  }

  const core: ResultHistoryCore = {
    spaceId,
    loadHistory(raw) {
      const origin = trustedOrigin(raw.origin)
      if (!Array.isArray(raw.records)) return failure('INVALID_INPUT', '历史记录必须是数组')
      const incoming: NormalizedHistoryRecord[] = [], seen = new Set<string>()
      for (const item of raw.records) { const record = normalizeHistoryRecord(item, origin); if (seen.has(record.id)) continue; seen.add(record.id); incoming.push(record) }
      const partition = partitions[origin], additions = incoming.filter((record) => !partition.has(record.id)).length
      if (partition.size + additions > maxHistoryPerOrigin) {
        return failure('HISTORY_CAPACITY_EXCEEDED', `历史容量已达上限（${maxHistoryPerOrigin}），未加载新记录；已有证据保留，请先归档`, { details: { capacity: maxHistoryPerOrigin, current: partition.size, incoming: additions } })
      }
      let loaded = 0, updated = 0
      for (const record of incoming) { if (partition.has(record.id)) updated += 1; else loaded += 1; partition.set(record.id, record) }
      return { ok: true, origin, loaded, updated, total: partition.size }
    },
    listHistory(raw) {
      const origin = trustedOrigin(raw.origin)
      const all = origin === 'live' ? liveHistoryItems() : [...partitions[origin].values()].map(listItemFromHistory)
      all.sort(compareListItems)
      return { origin, ...paged(all, raw) }
    },
    getHistoryDetail(raw) {
      const origin = trustedOrigin(raw.origin), id = typeof raw.id === 'string' ? raw.id.trim() : ''
      if (!id) throw new ResultHistoryError('INVALID_INPUT', '缺少成果标识')
      if (origin === 'live') { const candidate = candidates.get(id); if (candidate) return historyDetailFromCandidate(cloneCandidate(candidate)) }
      const record = partitions[origin].get(id)
      return record ? historyDetailFromRecord(record) : null
    },
    listCandidates(raw) { return sortedCandidates(raw?.status ? (c) => c.status === raw.status : undefined) },
    listUnread(raw) { return paged(unreadCandidates(), raw) },
    listReviewQueue(raw) { return paged(reviewCandidates(), raw) },
    listReturnedCandidates() { return sortedCandidates((c) => c.status === 'returned') },
    getCandidate(id) { const candidate = typeof id === 'string' ? candidates.get(id.trim()) : undefined; return candidate ? cloneCandidate(candidate) : null },
    getCandidateTrace(id) {
      const chain: CandidateRecord[] = [], seen = new Set<string>()
      let cursor = typeof id === 'string' ? candidates.get(id.trim()) : undefined
      while (cursor && !seen.has(cursor.id)) { chain.unshift(cloneCandidate(cursor)); seen.add(cursor.id); cursor = cursor.parentCandidateId ? candidates.get(cursor.parentCandidateId) : undefined }
      return chain.length ? chain : null
    },
    listActivity, formalSummary(range) {
      const all = [...candidates.values()]
      return {
        origin: 'live', candidates: all.length, unread: all.filter((c) => c.status === 'pending' && c.viewedAt === undefined).length,
        reviewPending: all.filter((c) => c.status === 'pending').length, returned: all.filter((c) => c.status === 'returned').length,
        adopted: all.filter((c) => c.status === 'adopted').length, activity: listActivity().length, yesterday: range ? yesterdayStats(range) : null,
      }
    },
    yesterdayStats,
    async ingestCandidate(raw) {
      if (!isRecord(raw) || !isRecord(raw.attempt) || !isRecord(raw.evidence)) return failure('INVALID_INPUT', '缺少尝试或证据')
      const attempt = raw.attempt as AttemptBinding, evidence = raw.evidence as EvidenceBundle
      if (attempt.spaceId !== spaceId) return failure('EVIDENCE_BINDING_MISMATCH', '尝试属于另一个空间，不能写入当前空间的成果')
      const verification = await verifyAttemptEvidence(attempt, evidence, { attachments: options.attachments })
      if (!verification.ok) return verification
      let parent: CandidateRecord | undefined
      if (typeof raw.parentCandidateId === 'string' && raw.parentCandidateId.trim()) {
        parent = candidates.get(raw.parentCandidateId.trim())
        if (!parent) return failure('CANDIDATE_NOT_FOUND', '返工引用的旧候选不存在')
        if (parent.attemptId === attempt.attemptId) return failure('INVALID_INPUT', '返工必须创建新尝试，不能复用旧尝试证据')
        if (parent.status !== 'returned') return failure('CANDIDATE_PARENT_NOT_RETURNED', '只有已退回的候选才能关联返工')
      }
      const id = candidateIdFor(spaceId, attempt.attemptId, attempt.answerSeq), existing = candidates.get(id)
      if (existing) {
        if (existing.contentDigest !== verification.answerDigest || existing.attemptId !== attempt.attemptId || existing.answerSeq !== attempt.answerSeq) {
          return failure('CANDIDATE_CONFLICT', '同一尝试与输出序号对应了不同内容，拒绝覆盖')
        }
        return { ok: true, created: false, candidate: cloneCandidate(existing) }
      }
      if (candidates.size >= maxCandidates) {
        return failure('HISTORY_CAPACITY_EXCEEDED', `候选容量已达上限（${maxCandidates}），请先归档；未删除任何已有证据`, { details: { capacity: maxCandidates, current: candidates.size } })
      }
      const at = now()
      const candidate: CandidateRecord = {
        id, origin: 'live', spaceId, attemptId: attempt.attemptId, rootSessionId: attempt.rootSessionId, taskId: attempt.taskId,
        ...(typeof attempt.taskRevision === 'number' ? { taskRevision: attempt.taskRevision } : {}),
        memberId: attempt.memberId, turn: attempt.turn, answerSeq: attempt.answerSeq, baseRevision: attempt.baseRevision, target: { ...attempt.target },
        title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim().slice(0, 200) : '未命名成果',
        content: verification.answerText, contentDigest: verification.answerDigest, createdAt: at, status: 'pending',
        ...(parent ? { parentCandidateId: parent.id } : {}),
        ...(typeof raw.reworkReason === 'string' && raw.reworkReason.trim() ? { reworkReason: raw.reworkReason.trim().slice(0, 500) } : {}),
        verification: 'verified', skill: { ...attempt.skill }, invocation: verification.invocation,
        attachments: verification.attachments.map((item) => ({ ...item })), input: normalizeCandidateInput(raw.input),
        decisions: [{ type: 'created', at, attemptId: attempt.attemptId, answerSeq: attempt.answerSeq, ...(typeof raw.actorId === 'string' && raw.actorId ? { actorId: raw.actorId } : {}) }],
      }
      candidates.set(id, candidate)
      return { ok: true, created: true, candidate: cloneCandidate(candidate) }
    },
    async markViewed(raw) {
      const origin = trustedOrigin(raw.origin)
      if (origin !== 'live') return failure('READ_ONLY_ORIGIN', '示例或历史回放只读，不写已读状态')
      const candidate = candidates.get(typeof raw.candidateId === 'string' ? raw.candidateId.trim() : '')
      if (!candidate) return failure('CANDIDATE_NOT_FOUND', '未找到该正式候选')
      if (candidate.viewedAt !== undefined) return { ok: true, changed: false, value: cloneCandidate(candidate) }
      const at = now()
      candidate.viewedAt = at
      candidate.decisions = [...candidate.decisions, { type: 'viewed', at, ...(typeof raw.actorId === 'string' && raw.actorId ? { actorId: raw.actorId } : {}) }]
      return { ok: true, changed: true, value: cloneCandidate(candidate) }
    },
    async returnCandidate(raw) {
      const origin = trustedOrigin(raw.origin)
      if (origin !== 'live') return failure('READ_ONLY_ORIGIN', '示例或历史回放只读，不能退回')
      const candidate = candidates.get(typeof raw.candidateId === 'string' ? raw.candidateId.trim() : '')
      if (!candidate) return failure('CANDIDATE_NOT_FOUND', '未找到该正式候选')
      if (candidate.status !== 'pending') return failure('CANDIDATE_NOT_RETURNABLE', '只有待审核候选可以退回')
      const reason = typeof raw.reason === 'string' ? raw.reason.trim() : ''
      if (!reason || reason.length > 500 || !reason.replace(/[\s\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/gu, '')) {
        return failure('RETURN_REASON_REQUIRED', '退回必须填写原因（1–500 字）')
      }
      const at = now()
      candidate.status = 'returned'; candidate.returnedAt = at; candidate.returnReason = reason
      candidate.decisions = [...candidate.decisions, { type: 'returned', at, reason, ...(typeof raw.actorId === 'string' && raw.actorId ? { actorId: raw.actorId } : {}) }]
      return { ok: true, changed: true, value: cloneCandidate(candidate) }
    },
    async adoptCandidate(raw) {
      const origin = trustedOrigin(raw.origin)
      if (origin !== 'live') return failure('READ_ONLY_ORIGIN', '示例或历史回放只读，不能采纳为正式版本')
      const candidate = candidates.get(typeof raw.candidateId === 'string' ? raw.candidateId.trim() : '')
      if (!candidate) return failure('CANDIDATE_NOT_FOUND', '未找到该正式候选')
      const expectedRevision = raw.expectedRevision
      if (typeof expectedRevision !== 'number' || !Number.isInteger(expectedRevision) || expectedRevision < 0) return failure('INVALID_INPUT', '采纳必须提供当前修订号')
      const mutationId = typeof raw.mutationId === 'string' ? raw.mutationId.trim() : ''
      if (!mutationId || mutationId.length > 200) return failure('INVALID_INPUT', '采纳必须提供有效的变更标识')
      const priorMutation = adoptionsByMutation.get(mutationId)
      if (priorMutation && (priorMutation.candidateId !== candidate.id || priorMutation.expectedRevision !== expectedRevision)) {
        return failure('REQUEST_CONFLICT', '同一变更标识对应了不同候选或修订，请重新读取后再试')
      }
      if (candidate.status === 'adopted') {
        const adopted = [...candidate.decisions].reverse().find((decision) => decision.type === 'adopted')
        if (adopted?.mutationId === mutationId && candidate.versionId) {
          let version: FormalVersion | null = null
          try { version = await versions.readVersion(candidate.versionId) } catch { version = null }
          const replayTarget = version?.target
          const replayTargetMatches = isRecord(replayTarget)
            && replayTarget.pageId === candidate.target.pageId && replayTarget.documentId === candidate.target.documentId
            && (replayTarget.projectId ?? null) === candidate.target.projectId
          if (version && version.id === candidate.versionId && version.candidateId === candidate.id
            && version.spaceId === spaceId && version.revision === candidate.adoptedRevision
            && typeof version.content === 'string' && sha256Hex(version.content) === candidate.contentDigest
            && version.contentDigest === candidate.contentDigest && replayTargetMatches) {
            return { ok: true, changed: false, candidate: cloneCandidate(candidate), version }
          }
          return failure('VERSION_READBACK_MISMATCH', '采纳重放回读的正式版本与候选证据不一致，未返回')
        }
        return failure('CANDIDATE_NOT_ADOPTABLE', '该候选已采纳，不能重复写入正式版本')
      }
      if (candidate.status !== 'pending') return failure('CANDIDATE_NOT_ADOPTABLE', '已退回的候选不能直接采纳，请基于返工产生的新候选操作')

      // 上一次已落版本但回读失败时，同一变更标识只补回读与标记，不再写第二版。
      let saved: FormalVersion | null = null, saveError: unknown = null
      try { saved = await versions.findByMutation(mutationId) } catch { saved = null }
      if (saved && (saved.candidateId !== candidate.id || saved.contentDigest !== candidate.contentDigest)) {
        return failure('REQUEST_CONFLICT', '变更标识已对应其他候选或内容，拒绝覆盖')
      }
      const input: SaveFormalVersionInput = {
        spaceId, mutationId, candidateId: candidate.id, target: { ...candidate.target }, title: candidate.title, content: candidate.content,
        contentDigest: candidate.contentDigest, baseRevision: expectedRevision, attemptId: candidate.attemptId, rootSessionId: candidate.rootSessionId,
        taskId: candidate.taskId, memberId: candidate.memberId, turn: candidate.turn, answerSeq: candidate.answerSeq,
        skill: { ...candidate.skill }, invocation: { ...candidate.invocation },
      }
      if (!saved) {
        let current: { readonly revision: number } | null = null
        try { current = await versions.current({ spaceId, ...candidate.target }) } catch { return failure('VERSION_READ_FAILED', '无法读取正式版本当前修订，未采纳') }
        const currentRevision = current?.revision ?? 0
        if (candidate.baseRevision !== expectedRevision || currentRevision !== expectedRevision) {
          return failure('REVISION_CONFLICT', `候选基于修订 ${candidate.baseRevision}，当前修订 ${currentRevision}，不能覆盖新稿；请先展示差异`, {
            currentRevision, candidateRevision: candidate.baseRevision, expectedRevision,
          })
        }
        try { saved = await versions.saveVersion(input) } catch (error) { saveError = error }
        if (!saved) { try { saved = await versions.findByMutation(mutationId) } catch { saved = null } }
      }
      if (!saved) {
        const code = isRecord(saveError) && typeof saveError.code === 'string' ? saveError.code : ''
        const saveMessage = isRecord(saveError) && typeof saveError.message === 'string' ? saveError.message : ''
        if (code === 'REVISION_CONFLICT') return failure('REVISION_CONFLICT', '正式版本写入时修订已变化，未采纳；请先展示差异')
        if (code === 'HISTORY_CAPACITY_EXCEEDED' || (code === 'REQUEST_CONFLICT' && /上限/.test(saveMessage))) {
          return failure('HISTORY_CAPACITY_EXCEEDED', '正式版本容量已满，请先归档；未覆盖已有版本')
        }
        return failure('VERSION_WRITE_FAILED', '正式版本写入失败，未标记采纳，可稍后重试')
      }
      let readback: FormalVersion | null = null
      try { readback = await versions.readVersion(saved.id) } catch { readback = null }
      if (!readback || typeof readback.content !== 'string') return failure('VERSION_READBACK_MISMATCH', '正式版本写入后回读失败，未标记采纳；重试只补回读与标记')
      const readDigest = sha256Hex(readback.content)
      const target = readback.target, sameTarget = isRecord(target) && target.pageId === candidate.target.pageId && target.documentId === candidate.target.documentId && (target.projectId ?? null) === candidate.target.projectId
      if (readback.id !== saved.id || readback.candidateId !== candidate.id || readback.spaceId !== spaceId || !sameTarget
        || readDigest !== candidate.contentDigest
        || (readback.contentDigest !== undefined && readback.contentDigest !== readDigest)
        || readback.revision !== expectedRevision + 1) {
        return failure('VERSION_READBACK_MISMATCH', '正式版本回读内容、归属或修订与候选不一致，未标记采纳')
      }
      const at = now()
      candidate.status = 'adopted'; candidate.adoptedAt = at; if (candidate.viewedAt === undefined) candidate.viewedAt = at
      candidate.versionId = readback.id; candidate.adoptedRevision = readback.revision
      candidate.decisions = [...candidate.decisions, { type: 'adopted', at, versionId: readback.id, revision: readback.revision, mutationId, ...(typeof raw.actorId === 'string' && raw.actorId ? { actorId: raw.actorId } : {}) }]
      adoptionsByMutation.set(mutationId, { candidateId: candidate.id, expectedRevision })
      return { ok: true, changed: true, candidate: cloneCandidate(candidate), version: readback }
    },
  }
  return core
}
