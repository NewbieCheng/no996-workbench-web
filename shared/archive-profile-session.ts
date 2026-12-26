/**
 * P4-17｜档案上下文、切换代次与迟到结果路由（session；由 archive-profile-policy facade 转出）。
 */
import {
  contextOf, validateArchiveIsolation,
  type ArchiveContext, type ArchiveHostOptions, type ArchiveHostState, type ArchiveProfile,
  type ArchiveTicket, type LateResultRoute, type SwitchArchiveResult,
} from './archive-profile-model.ts'

export class ArchiveProfileHost {
  private readonly profiles = new Map<string, ArchiveProfile>()
  private activeArchiveId: string
  private generation: number
  private currentContext: ArchiveContext

  constructor(profiles: readonly ArchiveProfile[], options: ArchiveHostOptions = {}) {
    const validation = validateArchiveIsolation(profiles)
    if (!validation.ok) {
      throw new Error(`ARCHIVE_ISOLATION_INVALID: ${validation.issues.map((issue) => issue.message).join('; ')}`)
    }
    for (const profile of profiles) this.profiles.set(profile.profileId, Object.freeze({ ...profile, bindings: Object.freeze([...profile.bindings]) }))
    const real = profiles.find((p) => p.kind === 'real') as ArchiveProfile
    const activeId = options.activeArchiveId ?? real.profileId
    const activeProfile = this.profiles.get(activeId)
    if (!activeProfile) throw new Error('ARCHIVE_NOT_FOUND: 初始活动档案不存在')
    const generation = Number.isInteger(options.generation) && (options.generation as number) >= 0 ? (options.generation as number) : 0
    this.activeArchiveId = activeId
    this.generation = generation
    this.currentContext = contextOf(activeProfile, generation, true)
  }

  listProfiles(): readonly ArchiveProfile[] {
    return [...this.profiles.values()]
  }

  current(): ArchiveContext {
    return this.currentContext
  }

  capture(): ArchiveTicket {
    const c = this.currentContext
    return Object.freeze({
      archiveId: c.archiveId,
      generation: c.generation,
      sessionId: c.sessionId,
      kind: c.kind,
      root: c.root,
      libraryId: c.libraryId,
      myBrainId: c.myBrainId,
      indexId: c.indexId,
    })
  }

  isCurrent(ticket: ArchiveTicket | null | undefined): boolean {
    if (!ticket) return false
    const c = this.currentContext
    return (
      c.active === true &&
      ticket.archiveId === c.archiveId &&
      ticket.generation === c.generation &&
      ticket.sessionId === c.sessionId &&
      ticket.kind === c.kind &&
      ticket.root === c.root &&
      ticket.libraryId === c.libraryId &&
      ticket.myBrainId === c.myBrainId &&
      ticket.indexId === c.indexId
    )
  }

  /** 切换前核实当前档案与代次；成功后递增代次并停用旧上下文。 */
  switchTo(archiveId: string, expected?: { readonly archiveId: string; readonly generation: number }): SwitchArchiveResult {
    if (expected && (expected.archiveId !== this.activeArchiveId || expected.generation !== this.generation)) {
      return { ok: false, code: 'STALE_ARCHIVE_CONTEXT', message: '当前档案或代次已变化，请先重新核对当前档案' }
    }
    const target = this.profiles.get(archiveId)
    if (!target) return { ok: false, code: 'ARCHIVE_NOT_FOUND', message: '目标档案不存在' }
    const validation = validateArchiveIsolation(this.listProfiles())
    if (!validation.ok) return { ok: false, code: 'ARCHIVE_ISOLATION_INVALID', message: '档案隔离校验失败' }
    const deactivated = [this.activeArchiveId]
    this.activeArchiveId = target.profileId
    this.generation += 1
    this.currentContext = contextOf(target, this.generation, true)
    return { ok: true, context: this.currentContext, deactivated }
  }

  /** 跨档案或旧代次的迟到结果只能回原档案核对，不能写当前页。 */
  routeLateResult(origin: ArchiveTicket): LateResultRoute {
    const current = this.currentContext
    if (origin.archiveId !== current.archiveId) {
      return Object.freeze({
        destination: 'origin-archive', requiresOriginRecheck: true, canWriteCurrentPage: false,
        originArchiveId: origin.archiveId, currentArchiveId: current.archiveId, code: 'CROSS_ARCHIVE_LATE_RESULT',
      })
    }
    if (!this.isCurrent(origin)) {
      return Object.freeze({
        destination: 'origin-archive', requiresOriginRecheck: true, canWriteCurrentPage: false,
        originArchiveId: origin.archiveId, currentArchiveId: current.archiveId, code: 'STALE_ARCHIVE_GENERATION',
      })
    }
    return Object.freeze({
      destination: 'current-page', requiresOriginRecheck: false, canWriteCurrentPage: true,
      originArchiveId: origin.archiveId, currentArchiveId: current.archiveId, code: 'CURRENT_ARCHIVE_MATCH',
    })
  }

  exportState(): ArchiveHostState {
    return { activeArchiveId: this.activeArchiveId, generation: this.generation }
  }
}
