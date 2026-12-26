/**
 * P4-17｜四开关回合装配、候选披露与建议审批（memory；由 archive-profile-policy facade 转出）。
 * 所有读写都经注入 reader/writer；不接真实 MyBrain、记忆引擎、知识库或模型。
 */
import { createHash } from 'node:crypto'
import {
  ARCHIVE_PROFILE_POLICY_FORMAT, ARCHIVE_PROFILE_POLICY_VERSION, CANDIDATE_PURPOSE_LABELS,
  DEFAULT_ARCHIVE_SWITCHES, FEATURE_SWITCHES, branch, clone, emptyTrace, exampleAllowedInArchive,
  formatCandidateDisclosure, isNonEmptyText, makeCandidate, normalizeSwitches, proposalCandidate,
  type ArchiveContext, type ArchiveProfile, type ArchiveProfileRuntimeOptions, type ArchiveProfileRuntimeState,
  type ArchiveSwitchSettings, type ArchiveTicket, type ArchiveTurnInput, type ArchiveTurnResult,
  type ArchiveTurnTrace, type ArchiveWritePermission, type BranchTrace, type DecideSuggestionInput,
  type ExampleProvenance, type FeatureSwitchName, type KnowledgeReader, type MemoryRecallReader,
  type MyBrainWriteReceipt, type MyBrainWriteRequest, type MyBrainWriter, type PendingSuggestion,
  type ProfileCandidate, type RecordShortNoteInput, type ShortNote, type SuggestionDecisionResult,
  type SuggestionExtractor, type SwitchArchiveResult,
} from './archive-profile-model.ts'
import { ArchiveProfileHost } from './archive-profile-session.ts'

export class ArchiveProfileRuntime {
  readonly host: ArchiveProfileHost
  private readonly writer: MyBrainWriter
  private readonly knowledgeReader: KnowledgeReader | undefined
  private readonly memoryReader: MemoryRecallReader | undefined
  private readonly suggestionExtractor: SuggestionExtractor | undefined
  private readonly permission: ArchiveWritePermission | undefined
  private readonly now: () => string
  private switches: ArchiveSwitchSettings
  private readonly proposals: PendingSuggestion[]
  private readonly shortNotes: ShortNote[]
  private readonly deciding = new Set<string>()

  constructor(options: ArchiveProfileRuntimeOptions) {
    if (!options || typeof options !== 'object' || !options.writer) {
      throw new TypeError('ArchiveProfileRuntime requires { profiles, writer }')
    }
    const persisted = options.state
    if (persisted && (persisted.format !== ARCHIVE_PROFILE_POLICY_FORMAT || persisted.version !== ARCHIVE_PROFILE_POLICY_VERSION)) {
      throw new Error('ARCHIVE_STATE_INVALID: 状态格式或版本不匹配')
    }
    this.host = new ArchiveProfileHost(options.profiles, persisted
      ? { activeArchiveId: persisted.activeArchiveId, generation: persisted.generation }
      : { activeArchiveId: options.activeArchiveId })
    this.writer = options.writer
    this.knowledgeReader = options.knowledgeReader
    this.memoryReader = options.memoryReader
    this.suggestionExtractor = options.suggestionExtractor
    this.permission = options.permission
    this.now = options.now ?? (() => new Date().toISOString())
    this.switches = persisted
      ? normalizeSwitches(DEFAULT_ARCHIVE_SWITCHES, persisted.switches)
      : normalizeSwitches(DEFAULT_ARCHIVE_SWITCHES, options.switches)
    this.proposals = persisted ? clone([...persisted.proposals]) : []
    this.shortNotes = persisted ? clone([...persisted.shortNotes]) : []
  }

  current(): ArchiveContext {
    return this.host.current()
  }

  ticket(): ArchiveTicket {
    return this.host.capture()
  }

  switchArchive(archiveId: string, expected?: { readonly archiveId: string; readonly generation: number }): SwitchArchiveResult {
    return this.host.switchTo(archiveId, expected)
  }

  getSwitches(): ArchiveSwitchSettings {
    return this.switches
  }

  setSwitches(partial: Partial<ArchiveSwitchSettings>): ArchiveSwitchSettings {
    this.switches = normalizeSwitches(this.switches, partial)
    return this.switches
  }

  listProposals(archiveId?: string): readonly PendingSuggestion[] {
    const id = archiveId ?? this.host.current().archiveId
    return clone(this.proposals.filter((p) => p.archiveId === id))
  }

  listShortNotes(archiveId?: string): readonly ShortNote[] {
    const id = archiveId ?? this.host.current().archiveId
    return clone(this.shortNotes.filter((n) => n.archiveId === id))
  }

  /** 短摘要仅是本档案本会话的临时上下文，不生成建议、不写 MyBrain。 */
  recordShortNote(input: RecordShortNoteInput): { readonly ok: boolean; readonly code: string; readonly noteId?: string } {
    if (!this.switches.shortSummary) return { ok: false, code: 'SHORT_SUMMARY_DISABLED' }
    if (!input || !isNonEmptyText(input.text, 1000)) return { ok: false, code: 'SHORT_NOTE_INVALID' }
    const ctx = this.host.current()
    const digest = createHash('sha256').update(`${ctx.archiveId}|${ctx.sessionId}|${input.text}`, 'utf8').digest('hex').slice(0, 12)
    const noteId = `note:${ctx.archiveId}:${digest}`
    if (!this.shortNotes.some((n) => n.id === noteId)) {
      this.shortNotes.push({
        id: noteId, archiveId: ctx.archiveId, sessionId: ctx.sessionId, text: input.text.trim(),
        audience: input.audience ?? 'session', createdAt: this.now(),
      })
    }
    return { ok: true, code: 'SHORT_NOTE_RECORDED', noteId }
  }

  async runTurn(input: ArchiveTurnInput): Promise<ArchiveTurnResult> {
    const switches = this.switches
    const ctx = this.host.current()
    const trace = emptyTrace(switches)
    const skipped: string[] = []
    const fail = (code: string, reason: string): ArchiveTurnResult => ({
      ok: false, code, ticket: null, block: '', injected: [], proposals: [], trace, skipped: [reason],
    })
    if (!input || typeof input !== 'object') return fail('TURN_INPUT_INVALID', 'turn:invalid')
    if (input.ticket && !this.host.isCurrent(input.ticket)) return fail('STALE_ARCHIVE_CONTEXT', 'turn:stale-ticket')
    if (!isNonEmptyText(input.userId, 200)) return fail('USER_REQUIRED', 'turn:user-required')
    for (const binding of input.bindingIds ?? []) {
      if (!ctx.bindings.includes(binding)) return fail('BINDING_NOT_IN_ARCHIVE', `binding:${binding}`)
    }
    const userText = typeof input.userText === 'string' ? input.userText.trim() : ''
    const query = (typeof input.query === 'string' ? input.query : userText).trim()
    if (!userText && !query) return fail('EMPTY_INPUT', 'turn:empty')
    const role: 'lead' | 'submember' = input.role === 'submember' ? 'submember' : 'lead'
    const ticket = this.host.capture()
    const injected: ProfileCandidate[] = []

    // 1) 知识检索：开关独立；只接受注入 reader 按 P4-16 校验后返回的当前档案/库摘录。
    let knowledgeTrace: BranchTrace
    if (!switches.knowledgeSearch) {
      knowledgeTrace = branch(false, false, 0, 'SWITCH_OFF')
    } else if (!this.knowledgeReader) {
      knowledgeTrace = branch(true, false, 0, 'NO_KNOWLEDGE_READER')
    } else if (!query) {
      knowledgeTrace = branch(true, false, 0, 'EMPTY_QUERY')
    } else {
      let count = 0
      let reason: string | null = null
      try {
        const result = await this.knowledgeReader({
          archiveId: ctx.archiveId, libraryId: ctx.libraryId, query, purpose: input.purpose ?? 'work-reference',
          userId: input.userId, projectId: input.projectId ?? '', sessionId: ctx.sessionId, role,
        })
        if (!result || result.ok !== true) {
          reason = result?.code ?? 'KNOWLEDGE_DENIED'
        } else if (result.archiveId !== ctx.archiveId || result.libraryId !== ctx.libraryId) {
          reason = 'KNOWLEDGE_SCOPE_MISMATCH'
        } else {
          for (const excerpt of result.excerpts ?? []) {
            if (!excerpt || !isNonEmptyText(excerpt.id, 300) || !isNonEmptyText(excerpt.text, 8000)) continue
            injected.push(makeCandidate(ctx, {
              id: `knowledge:${ctx.archiveId}:${excerpt.id}`,
              kind: 'knowledge', source: `knowledge:${ctx.libraryId}/${excerpt.source ?? excerpt.id}@${excerpt.version}`,
              sourceKind: 'knowledge', purpose: 'knowledge-reference',
              title: isNonEmptyText(excerpt.title, 300) ? excerpt.title : excerpt.id, text: excerpt.text, version: excerpt.version,
            }))
            count += 1
          }
          if (count === 0) reason = 'NO_KNOWLEDGE_MATCH'
        }
      } catch {
        reason = 'KNOWLEDGE_READ_FAILED'
      }
      knowledgeTrace = branch(true, true, count, reason)
    }

    // 2) 记忆召回：关闭只跳过本分支；子成员不复制主管的混合记忆。
    let memoryTrace: BranchTrace
    if (!switches.memoryRecall) {
      memoryTrace = branch(false, false, 0, 'SWITCH_OFF')
    } else if (role === 'submember') {
      memoryTrace = branch(true, false, 0, 'SUBMEMBER_NO_MEMORY_RECALL')
      skipped.push('memory:submember')
    } else if (!this.memoryReader) {
      memoryTrace = branch(true, false, 0, 'NO_MEMORY_READER')
    } else if (!query) {
      memoryTrace = branch(true, false, 0, 'EMPTY_QUERY')
    } else {
      let count = 0
      let reason: string | null = null
      try {
        const hits = await this.memoryReader({
          archiveId: ctx.archiveId, myBrainId: ctx.myBrainId, query, role, userId: input.userId, sessionId: ctx.sessionId,
        })
        for (const hit of hits ?? []) {
          if (!hit || !isNonEmptyText(hit.documentId, 300) || !isNonEmptyText(hit.text, 8000)) continue
          if (hit.archiveId !== ctx.archiveId || hit.myBrainId !== ctx.myBrainId) {
            skipped.push('memory:foreign-store')
            continue
          }
          if (ctx.kind === 'real' && hit.provenance === 'demo-proposal') {
            skipped.push('memory:demo-in-real')
            continue
          }
          injected.push(makeCandidate(ctx, {
            id: `memory:${ctx.archiveId}:${hit.documentId}`,
            kind: 'memory', source: `mybrain:${ctx.myBrainId}/${hit.source ?? hit.documentId}@v${hit.version}`,
            sourceKind: 'mybrain', purpose: 'memory-recall', title: isNonEmptyText(hit.title, 300) ? hit.title : hit.documentId,
            text: hit.text, version: hit.version,
          }))
          count += 1
        }
        if (count === 0) reason = 'NO_MEMORY_MATCH'
      } catch {
        reason = 'MEMORY_READ_FAILED'
      }
      memoryTrace = branch(true, true, count, reason)
    }

    // 3) 短摘要：本档案本会话；子成员只看到 audience 指向自己的授权摘录。
    let shortTrace: BranchTrace
    if (!switches.shortSummary) {
      shortTrace = branch(false, false, 0, 'SWITCH_OFF')
    } else {
      const notes = this.shortNotes.filter(
        (n) => n.archiveId === ctx.archiveId && n.sessionId === ctx.sessionId && (role === 'lead' || n.audience === input.userId),
      )
      for (const note of notes) {
        injected.push(makeCandidate(ctx, {
          id: `short-note:${note.id}`, kind: 'short-note',
          source: `short-summary:${ctx.archiveId}/${ctx.sessionId}/${note.id}`, sourceKind: 'short-summary',
          purpose: 'short-term-summary', title: '短期摘要', text: note.text, version: 1,
        }))
      }
      shortTrace = branch(true, false, notes.length, notes.length === 0 ? 'NO_SHORT_NOTES' : null)
    }

    // 4) 记忆建议：只生成待确认候选，绝不进入注入块或正式库。
    let proposalTrace: BranchTrace
    if (!switches.memoryProposal) {
      proposalTrace = branch(false, false, 0, 'SWITCH_OFF')
    } else if (role === 'submember') {
      proposalTrace = branch(true, false, 0, 'SUBMEMBER_NO_PROPOSALS')
      skipped.push('proposals:submember')
    } else if (!this.suggestionExtractor) {
      proposalTrace = branch(true, false, 0, 'NO_SUGGESTION_EXTRACTOR')
    } else if (!userText) {
      proposalTrace = branch(true, false, 0, 'EMPTY_INPUT')
    } else {
      let created = 0
      let reason: string | null = null
      try {
        const drafts = this.suggestionExtractor({ archiveId: ctx.archiveId, archiveKind: ctx.kind, userText })
        for (const draft of (drafts ?? []).slice(0, 10)) {
          if (!draft || !isNonEmptyText(draft.key, 120) || !isNonEmptyText(draft.title, 200) || !isNonEmptyText(draft.body, 4000)) continue
          const provenance: ExampleProvenance = draft.sourceKind === 'demo-seed' ? 'demo-proposal' : 'user-authored'
          if (!exampleAllowedInArchive(provenance, ctx.kind)) {
            skipped.push('proposal:provenance-not-allowed')
            continue
          }
          const id = `prop:${ctx.archiveId}:${draft.key}`
          const existing = this.proposals.find((p) => p.id === id)
          if (existing) {
            if (existing.status !== 'pending') skipped.push('proposal:already-decided')
            continue
          }
          this.proposals.push({
            id, archiveId: ctx.archiveId, archiveKind: ctx.kind, sourceKind: draft.sourceKind, provenance,
            sourceRef: isNonEmptyText(draft.sourceRef, 200) ? draft.sourceRef : `${draft.sourceKind}:${draft.key}`,
            purpose: 'memory-proposal', title: draft.title.trim(), body: draft.body.trim(), createdAt: this.now(),
            status: 'pending', documentId: null, decidedAt: null,
          })
          created += 1
        }
        if (created === 0 && reason === null) reason = 'NO_NEW_PROPOSALS'
      } catch {
        reason = 'SUGGESTION_EXTRACT_FAILED'
      }
      proposalTrace = branch(true, true, created, reason)
    }

    const block = injected.length === 0
      ? ''
      : [
          `<workbench_memory_context archive="${ctx.archiveId}" kind="${ctx.kind}" generation="${ctx.generation}">`,
          ...injected.map((c) => `[${c.purposeLabel}] ${c.title}\n${c.text}`),
          '</workbench_memory_context>',
        ].join('\n')
    const pending = this.proposals.filter((p) => p.archiveId === ctx.archiveId && p.status === 'pending').map(proposalCandidate)
    return {
      ok: true, code: 'TURN_ASSEMBLED', ticket, block,
      injected: Object.freeze(injected), proposals: Object.freeze(pending),
      trace: { knowledgeSearch: knowledgeTrace, memoryRecall: memoryTrace, shortSummary: shortTrace, memoryProposal: proposalTrace },
      skipped: Object.freeze(skipped),
    }
  }

  /**
   * 拒绝：只改本档案待确认状态，零写入。接受：复核当前档案/代次、目标
   * MyBrain 版本与写权限，然后仅经注入 writer 写入；失权或失败不回显原文。
   */
  async decideSuggestion(input: DecideSuggestionInput): Promise<SuggestionDecisionResult> {
    if (!input || typeof input !== 'object') return { ok: false, code: 'DECISION_INPUT_INVALID', message: '建议处理参数无效' }
    const suggestion = this.proposals.find((p) => p.id === input.suggestionId)
    if (!suggestion) return { ok: false, code: 'SUGGESTION_NOT_FOUND', message: '建议不存在' }
    if (input.decision !== 'accept' && input.decision !== 'reject') {
      return { ok: false, code: 'DECISION_INVALID', message: '只支持接受或拒绝' }
    }
    if (suggestion.status !== 'pending') return { ok: false, code: 'ALREADY_DECIDED', message: '建议已处理' }
    if (input.decision === 'reject') {
      suggestion.status = 'rejected'
      suggestion.decidedAt = this.now()
      return { ok: true, decision: 'rejected', suggestionId: suggestion.id, archiveId: suggestion.archiveId }
    }
    if (!isNonEmptyText(input.userId, 200)) return { ok: false, code: 'USER_REQUIRED', message: '缺少操作人，未写入' }
    const ctx = this.host.current()
    if (suggestion.archiveId !== ctx.archiveId) {
      return { ok: false, code: 'ARCHIVE_NOT_CURRENT', message: '建议不属于当前档案，未写入；请回原档案核对' }
    }
    if (!input.ticket || !this.host.isCurrent(input.ticket)) {
      return { ok: false, code: 'STALE_ARCHIVE_CONTEXT', message: '档案上下文已切换或失效，未写入' }
    }
    if (!exampleAllowedInArchive(suggestion.provenance, ctx.kind, suggestion.archiveId, ctx.archiveId)) {
      return { ok: false, code: 'PROVENANCE_NOT_ALLOWED', message: '来源不允许写入当前档案，未写入' }
    }
    if (typeof input.expectedVersion !== 'number' || !Number.isInteger(input.expectedVersion)) {
      return { ok: false, code: 'VERSION_REQUIRED', message: '缺少目标 MyBrain 版本，未写入' }
    }
    if (this.deciding.has(suggestion.id)) return { ok: false, code: 'DECISION_IN_PROGRESS', message: '建议正在处理中' }
    this.deciding.add(suggestion.id)
    try {
      let currentVersion: number
      try {
        currentVersion = await this.writer.version(ctx.archiveId, ctx.myBrainId)
      } catch {
        return { ok: false, code: 'VERSION_UNAVAILABLE', message: '无法核对目标 MyBrain 版本，未写入' }
      }
      if (currentVersion !== input.expectedVersion) {
        return { ok: false, code: 'VERSION_CONFLICT', message: '目标 MyBrain 版本已变化，未写入' }
      }
      let allowed = false
      try {
        allowed = this.permission
          ? await this.permission({ archiveId: ctx.archiveId, archiveKind: ctx.kind, myBrainId: ctx.myBrainId, root: ctx.root, userId: input.userId })
          : true
      } catch {
        allowed = false
      }
      if (allowed !== true) return { ok: false, code: 'WRITE_PERMISSION_DENIED', message: '当前账号无目标档案写权限，未写入' }
      // 权限/版本复核期间若已切换档案或已处理，放弃写入。
      if (!this.host.isCurrent(input.ticket) || suggestion.status !== 'pending') {
        return { ok: false, code: 'STALE_ARCHIVE_CONTEXT', message: '档案上下文已切换或建议已处理，未写入' }
      }
      let receipt: MyBrainWriteReceipt
      try {
        receipt = await this.writer.write({
          archiveId: ctx.archiveId, archiveKind: ctx.kind, root: ctx.root, myBrainId: ctx.myBrainId,
          suggestionId: suggestion.id, title: suggestion.title, body: suggestion.body, sourceRef: suggestion.sourceRef,
          purpose: 'memory-proposal-accepted', provenance: suggestion.provenance,
          expectedVersion: currentVersion, userId: input.userId,
        })
      } catch {
        return { ok: false, code: 'WRITE_FAILED', message: 'MyBrain 写入失败，建议保持待确认' }
      }
      if (
        !receipt || receipt.ok !== true || !isNonEmptyText(receipt.documentId, 300) ||
        typeof receipt.version !== 'number' || !Number.isInteger(receipt.version) || receipt.version <= currentVersion
      ) {
        return { ok: false, code: receipt?.code ?? 'WRITE_FAILED', message: 'MyBrain 写入未确认，建议保持待确认' }
      }
      suggestion.status = 'accepted'
      suggestion.documentId = receipt.documentId
      suggestion.decidedAt = this.now()
      return {
        ok: true, decision: 'accepted', suggestionId: suggestion.id, archiveId: ctx.archiveId,
        documentId: receipt.documentId, version: receipt.version,
      }
    } finally {
      this.deciding.delete(suggestion.id)
    }
  }

  /** 序列化可持久化状态；重建运行时时连同注入存储快照恢复，隔离仍成立。 */
  exportState(): ArchiveProfileRuntimeState {
    const hostState = this.host.exportState()
    return clone({
      format: ARCHIVE_PROFILE_POLICY_FORMAT,
      version: ARCHIVE_PROFILE_POLICY_VERSION,
      activeArchiveId: hostState.activeArchiveId,
      generation: hostState.generation,
      switches: this.switches,
      proposals: this.proposals,
      shortNotes: this.shortNotes,
    })
  }
}

export function createArchiveProfileRuntime(options: ArchiveProfileRuntimeOptions): ArchiveProfileRuntime {
  return new ArchiveProfileRuntime(options)
}
