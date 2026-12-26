/** P4-20 有适配时的工程绑定、导出任务阶段与成片登记（纯内存、合成回执）。 */
import { digest, nonEmpty, validateStoryboard, type StoryboardDraft, type StoryboardIssue } from './video-storyboard-model.ts'
import { confirmationStatus, type StoryboardConfirmation } from './video-storyboard-confirm.ts'
import { inspectVideoFile, verifyVideoPlugin, type PluginVerification, type VideoAdapterContract, type VideoFileProbe, type VideoPluginInstallation, type VideoTargetFormat } from './video-handoff-adapter.ts'
export const VIDEO_EXPORT_SCOPE = 'video-export' as const
/* ---------- 5. 绑定、导出任务阶段与成片登记 ---------- */
export interface ExportAuthorization {
  readonly id: string; readonly scope: typeof VIDEO_EXPORT_SCOPE
  readonly bindingId: string; readonly storyboardVersion: string
  readonly approvedBy: string; readonly approvedAt: string
}
export interface DraftReadbackRecord { readonly verified: boolean; readonly receiptId: string; readonly at: string; readonly detail: string }
export interface ProjectBinding {
  readonly id: string; readonly spaceId: string; readonly businessProjectId: string
  readonly pluginId: string; readonly pluginVersion: string; readonly verificationFingerprint: string
  readonly pluginProjectId: string; readonly subWorkId: string; readonly sessionRef: string
  readonly projectIdentity: string; readonly location: string; readonly title: string
  readonly authorizedRoots: readonly string[]; readonly targetFormat: VideoTargetFormat
  readonly storyboardVersion: string; readonly status: 'active' | 'needs-relocation'; readonly statusReason: string | null
  readonly createdAt: string; readonly updatedAt: string
  readonly exportTaskIds: readonly string[]; readonly draftReadback: DraftReadbackRecord | null
  readonly relocationHistory: readonly { readonly from: string; readonly to: string; readonly at: string }[]
}
export interface BindProjectInput {
  readonly businessProjectId: string; readonly pluginProjectId: string; readonly subWorkId: string
  readonly sessionRef: string; readonly projectIdentity: string; readonly location: string; readonly title: string
  readonly authorizedRoots: readonly string[]; readonly targetFormat: VideoTargetFormat
  readonly storyboard: StoryboardDraft; readonly confirmation: StoryboardConfirmation | null | undefined
}
export type BindProjectFailureCode =
  | 'adapter-not-ready' | 'storyboard-incomplete' | 'confirmation-required' | 'confirmation-stale'
  | 'invalid-binding' | 'duplicate-binding' | 'binding-conflict' | 'binding-busy'
export type BindProjectResult =
  | { readonly ok: true; readonly binding: ProjectBinding; readonly updated: boolean }
  | { readonly ok: false; readonly code: BindProjectFailureCode; readonly message: string; readonly bindingId?: string; readonly issues?: readonly StoryboardIssue[] }
export type ExportTaskStatus = 'requested' | 'queued' | 'running' | 'unknown' | 'unverified' | 'failed' | 'succeeded'
export type ExportStage = 'draft-readback' | 'export-request' | 'queued' | 'running' | 'failed' | 'succeeded'
export interface StageRecord { readonly recorded: boolean; readonly at: string | null; readonly receiptId: string | null; readonly detail: string }
export interface TaskHistoryEntry { readonly status: ExportTaskStatus; readonly at: string; readonly receiptId: string | null; readonly detail: string }
export interface VideoDeliverable {
  readonly id: string; readonly taskId: string; readonly bindingId: string; readonly storyboardVersion: string
  readonly pluginProjectId: string; readonly subWorkId: string; readonly filePath: string
  readonly format: VideoTargetFormat; readonly byteSize: number; readonly registeredAt: string
  readonly openable: true; readonly evidence: 'plugin-success-receipt+file-readback'
}
export interface ExportTask {
  readonly id: string; readonly bindingId: string; readonly spaceId: string
  readonly pluginId: string; readonly pluginVersion: string; readonly verificationFingerprint: string
  readonly pluginProjectId: string; readonly subWorkId: string; readonly sessionRef: string
  readonly storyboardVersion: string; readonly targetFormat: VideoTargetFormat; readonly authorizedRoots: readonly string[]
  readonly status: ExportTaskStatus; readonly statusNote: string
  readonly createdAt: string; readonly updatedAt: string
  readonly stages: Readonly<Record<ExportStage, StageRecord>>
  readonly deliverable: VideoDeliverable | null
  readonly history: readonly TaskHistoryEntry[]
}
export interface DraftReadbackReceipt {
  readonly kind: 'draft-readback'; readonly receiptId: string
  readonly pluginId: string; readonly spaceId: string; readonly pluginProjectId: string; readonly subWorkId: string
  readonly storyboardVersion: string
  /** 插件回读到的草稿摘要，必须等于已确认分镜版本。 */
  readonly readbackDigest: string
  readonly simulated?: boolean; readonly receivedAt: string
}
export interface ExportStatusReceipt {
  readonly kind: 'export-status'; readonly receiptId: string
  readonly pluginId: string; readonly spaceId: string; readonly pluginProjectId: string; readonly subWorkId: string
  readonly taskId: string; readonly storyboardVersion: string
  readonly status: 'queued' | 'running' | 'failed' | 'succeeded' | 'unknown'
  readonly error?: string; readonly file?: { readonly path: string; readonly format: VideoTargetFormat }
  readonly simulated?: boolean; readonly receivedAt: string
}
export type PluginReceipt = DraftReadbackReceipt | ExportStatusReceipt
export interface SimulatedEvidence {
  readonly receiptId: string; readonly kind: 'draft-readback' | 'export-status'; readonly status: string
  readonly taskId: string | null; readonly bindingId: string; readonly receivedAt: string; readonly detail: string
}
export interface RejectedReceipt { readonly receiptId: string; readonly code: string; readonly message: string; readonly at: string }
export type ReceiptFailureCode =
  | 'invalid-receipt' | 'binding-not-found' | 'unknown-task' | 'wrong-work-receipt'
  | 'wrong-version-receipt' | 'draft-readback-mismatch' | 'duplicate-receipt'
export type ReceiptResult =
  | { readonly ok: true; readonly kind: 'draft-readback' | 'export-status'; readonly status: ExportTaskStatus | null; readonly deliverable: VideoDeliverable | null; readonly simulated: boolean; readonly ignored: boolean; readonly message: string }
  | { readonly ok: false; readonly code: ReceiptFailureCode; readonly message: string }
export type ApproveExportFailureCode =
  | 'adapter-not-ready' | 'binding-not-found' | 'project-needs-relocation' | 'binding-needs-review'
  | 'confirmation-stale' | 'draft-readback-required' | 'invalid-approval'
export type ApproveExportResult =
  | { readonly ok: true; readonly authorization: ExportAuthorization }
  | { readonly ok: false; readonly code: ApproveExportFailureCode; readonly message: string }
export type RequestExportFailureCode =
  | 'export-not-approved' | 'adapter-not-ready' | 'binding-not-found' | 'project-needs-relocation'
  | 'binding-needs-review' | 'export-authorization-stale' | 'draft-readback-required' | 'duplicate-task-id'
export type RequestExportResult =
  | { readonly ok: true; readonly created: boolean; readonly reused: boolean; readonly taskId: string; readonly task: ExportTask; readonly message: string }
  | { readonly ok: false; readonly code: RequestExportFailureCode; readonly message: string }
export type RelocateResult =
  | { readonly ok: true; readonly binding: ProjectBinding; readonly moved: boolean }
  | { readonly ok: false; readonly code: 'adapter-not-ready' | 'binding-not-found' | 'invalid-candidate' | 'identity-mismatch'; readonly message: string }
export interface VideoHandoffRegistryOptions {
  readonly contract: VideoAdapterContract; readonly spaceId: string
  readonly fileProbe?: VideoFileProbe; readonly now?: () => string
}
function emptyStage(): StageRecord { return { recorded: false, at: null, receiptId: null, detail: '' } }
/**
 * 有适配时的核验登记表（纯内存、合成回执）：
 * - 按稳定身份（空间 + 插件 + 插件工程 + 子作品）查重，不按标题；
 * - 草稿回读、导出请求、排队、执行、失败、成功分别记录；
 * - 状态未知复用原任务核对，不重导；工程移走只重定位，不认领同名工程；
 * - 只有真实插件成功回执匹配本次版本，且文件回读通过，才登记可打开成片。
 */
export class VideoHandoffRegistry {
  private readonly contract: VideoAdapterContract
  private readonly spaceId: string
  private readonly fileProbe: VideoFileProbe | undefined
  private readonly now: () => string
  private installation: VideoPluginInstallation | null = null
  private verification: PluginVerification | null = null
  private readonly bindings = new Map<string, ProjectBinding>()
  private readonly bindingIndex = new Map<string, string>()
  private readonly tasks = new Map<string, ExportTask>()
  private readonly deliverables = new Map<string, VideoDeliverable>()
  private readonly authTasks = new Map<string, string>()
  private readonly simulatedEvidence: SimulatedEvidence[] = []
  private readonly rejectedReceipts: RejectedReceipt[] = []
  private readonly seenReceiptIds = new Set<string>()
  private taskSeq = 0
  constructor(options: VideoHandoffRegistryOptions) {
    this.contract = options.contract
    this.spaceId = options.spaceId
    this.fileProbe = options.fileProbe
    this.now = options.now ?? (() => new Date().toISOString())
  }
  getVerification(): PluginVerification | null { return this.verification }
  getInstallation(): VideoPluginInstallation | null { return this.installation }
  /** 升级、切空间、停用或恢复后都必须重新调用本方法核验。 */
  verify(installation: VideoPluginInstallation | null, checkedAt: string = this.now()): PluginVerification {
    this.installation = installation
    this.verification = verifyVideoPlugin(installation, this.contract, this.spaceId, checkedAt)
    return this.verification
  }
  private linkable(): PluginVerification | null {
    return this.verification && this.verification.state === 'linkable' && this.verification.autoCallAllowed ? this.verification : null
  }
  private adapterNotReady(): string {
    return `视频插件未处于可联动状态（${this.verification?.state ?? '未核验'}），仅保留手动交接清单。`
  }
  private stableKey(pluginProjectId: string, subWorkId: string): string {
    return [this.spaceId, this.contract.pluginId, pluginProjectId, subWorkId].join('\u0000')
  }
  bindProject(input: BindProjectInput): BindProjectResult {
    const verification = this.linkable()
    if (!verification) return { ok: false, code: 'adapter-not-ready', message: this.adapterNotReady() }
    const issues = validateStoryboard(input.storyboard)
    if (issues.length > 0) return { ok: false, code: 'storyboard-incomplete', message: '分镜未通过校验，不建立工程绑定。', issues }
    if (!input.confirmation) return { ok: false, code: 'confirmation-required', message: '分镜尚未确认，不建立工程绑定。' }
    const status = confirmationStatus(input.storyboard, input.confirmation)
    if (!status.current) return { ok: false, code: 'confirmation-stale', message: '分镜已修改或确认已过期，请重新确认后再绑定。' }
    const ids = [input.businessProjectId, input.pluginProjectId, input.subWorkId, input.sessionRef, input.projectIdentity, input.location]
    if (ids.some((value) => !nonEmpty(value)) || !Array.isArray(input.authorizedRoots) || input.authorizedRoots.length === 0 || input.authorizedRoots.some((root) => !nonEmpty(root))) {
      return { ok: false, code: 'invalid-binding', message: '绑定缺少业务项目、插件工程、子作品、会话引用、工程身份、位置或获准读取目录。' }
    }
    if (input.targetFormat !== 'mp4' && input.targetFormat !== 'webm') return { ok: false, code: 'invalid-binding', message: `不支持的成片目标格式：${String(input.targetFormat)}` }
    const businessProjectId = input.businessProjectId.trim()
    const pluginProjectId = input.pluginProjectId.trim()
    const subWorkId = input.subWorkId.trim()
    const key = this.stableKey(pluginProjectId, subWorkId)
    const now = this.now()
    const existingId = this.bindingIndex.get(key)
    const existing = existingId ? this.bindings.get(existingId) : undefined
    const version = status.storyboardVersion
    if (existing) {
      if (existing.businessProjectId !== businessProjectId) return { ok: false, code: 'binding-conflict', message: '该插件子作品已绑定到其他业务项目，不覆盖原绑定。', bindingId: existing.id }
      if (existing.projectIdentity !== input.projectIdentity.trim()) return { ok: false, code: 'binding-conflict', message: '工程身份与原绑定不一致，不覆盖原绑定。', bindingId: existing.id }
      if (existing.storyboardVersion === version && existing.verificationFingerprint === verification.fingerprint) {
        return { ok: false, code: 'duplicate-binding', message: '相同空间、插件工程与子作品已绑定，未重复登记。', bindingId: existing.id }
      }
      const inFlight = existing.exportTaskIds.some((taskId) => {
        const task = this.tasks.get(taskId)
        return task !== undefined && (task.status === 'requested' || task.status === 'queued' || task.status === 'running' || task.status === 'unknown')
      })
      if (inFlight) return { ok: false, code: 'binding-busy', message: '原绑定仍有进行中或状态未知的导出任务，暂不更新绑定。', bindingId: existing.id }
      const updated: ProjectBinding = {
        ...existing, pluginVersion: verification.version ?? existing.pluginVersion, verificationFingerprint: verification.fingerprint,
        sessionRef: input.sessionRef.trim(), location: input.location, title: input.title,
        authorizedRoots: [...input.authorizedRoots], targetFormat: input.targetFormat, storyboardVersion: version,
        draftReadback: existing.storyboardVersion === version ? existing.draftReadback : null, updatedAt: now,
      }
      this.bindings.set(existing.id, updated)
      return { ok: true, binding: updated, updated: true }
    }
    const binding: ProjectBinding = {
      id: digest('bind', key), spaceId: this.spaceId, businessProjectId, pluginId: this.contract.pluginId,
      pluginVersion: verification.version ?? '', verificationFingerprint: verification.fingerprint,
      pluginProjectId, subWorkId, sessionRef: input.sessionRef.trim(), projectIdentity: input.projectIdentity.trim(),
      location: input.location, title: input.title, authorizedRoots: [...input.authorizedRoots], targetFormat: input.targetFormat,
      storyboardVersion: version, status: 'active', statusReason: null, createdAt: now, updatedAt: now,
      exportTaskIds: [], draftReadback: null, relocationHistory: [],
    }
    this.bindings.set(binding.id, binding)
    this.bindingIndex.set(key, binding.id)
    return { ok: true, binding, updated: false }
  }
  getBinding(bindingId: string): ProjectBinding | null { return this.bindings.get(bindingId) ?? null }
  listBindings(): readonly ProjectBinding[] { return [...this.bindings.values()] }
  /** 观察工程被移走/不可读：只标记待重定位，不新建工程、不删除旧任务或成片引用。 */
  reportProjectMissing(bindingId: string, reason = '工程已移走或位置不可读，请核实原身份后重定位。'): { readonly ok: true; readonly binding: ProjectBinding } | { readonly ok: false; readonly code: 'binding-not-found'; readonly message: string } {
    const binding = this.bindings.get(bindingId)
    if (!binding) return { ok: false, code: 'binding-not-found', message: '未找到原工程绑定。' }
    const updated: ProjectBinding = { ...binding, status: 'needs-relocation', statusReason: reason, updatedAt: this.now() }
    this.bindings.set(bindingId, updated)
    return { ok: true, binding: updated }
  }
  /** 只有插件工程 ID 与工程身份都与原绑定一致才恢复引用；同名新工程一律拒绝。 */
  relocateProject(bindingId: string, candidate: { readonly location: string; readonly pluginProjectId: string; readonly projectIdentity: string; readonly title?: string }): RelocateResult {
    if (!this.linkable()) return { ok: false, code: 'adapter-not-ready', message: this.adapterNotReady() }
    const binding = this.bindings.get(bindingId)
    if (!binding) return { ok: false, code: 'binding-not-found', message: '未找到原工程绑定。' }
    if (!nonEmpty(candidate.location) || !nonEmpty(candidate.pluginProjectId) || !nonEmpty(candidate.projectIdentity)) {
      return { ok: false, code: 'invalid-candidate', message: '重定位候选缺少位置、插件工程 ID 或工程身份。' }
    }
    if (candidate.pluginProjectId.trim() !== binding.pluginProjectId || candidate.projectIdentity.trim() !== binding.projectIdentity) {
      return { ok: false, code: 'identity-mismatch', message: '候选工程与原绑定的工程 ID 或身份不一致；同名新工程不认领、不覆盖。' }
    }
    const now = this.now()
    const moved = candidate.location !== binding.location
    const updated: ProjectBinding = {
      ...binding, location: candidate.location, status: 'active', statusReason: null, updatedAt: now,
      relocationHistory: moved ? [...binding.relocationHistory, { from: binding.location, to: candidate.location, at: now }] : binding.relocationHistory,
    }
    this.bindings.set(bindingId, updated)
    return { ok: true, binding: updated, moved }
  }
  /** 单独的用户导出授权：必须对应当前绑定版本与已确认分镜，不能由分镜确认自动推导。 */
  approveExport(bindingId: string, storyboard: StoryboardDraft, confirmation: StoryboardConfirmation | null | undefined, approval: { readonly approvedBy: string; readonly approvedAt: string }): ApproveExportResult {
    const verification = this.linkable()
    if (!verification) return { ok: false, code: 'adapter-not-ready', message: this.adapterNotReady() }
    const binding = this.bindings.get(bindingId)
    if (!binding) return { ok: false, code: 'binding-not-found', message: '未找到工程绑定。' }
    if (binding.status !== 'active') return { ok: false, code: 'project-needs-relocation', message: binding.statusReason ?? '工程已移走，请先核实原身份并重定位。' }
    if (binding.verificationFingerprint !== verification.fingerprint) return { ok: false, code: 'binding-needs-review', message: '插件已升级或环境变化，请重新核验并绑定后再授权导出。' }
    const status = confirmationStatus(storyboard, confirmation)
    if (!confirmation || !status.current || status.storyboardVersion !== binding.storyboardVersion) {
      return { ok: false, code: 'confirmation-stale', message: '分镜确认与当前绑定版本不一致，请重新确认后再授权导出。' }
    }
    if (!binding.draftReadback?.verified) return { ok: false, code: 'draft-readback-required', message: '尚未核对插件草稿回读，暂不授权导出。' }
    if (!nonEmpty(approval.approvedBy) || !nonEmpty(approval.approvedAt)) return { ok: false, code: 'invalid-approval', message: '导出授权缺少确认人或时间。' }
    const approvedBy = approval.approvedBy.trim()
    const approvedAt = approval.approvedAt.trim()
    return {
      ok: true,
      authorization: {
        id: digest('export-auth', { bindingId: binding.id, storyboardVersion: binding.storyboardVersion, approvedBy, approvedAt }),
        scope: VIDEO_EXPORT_SCOPE, bindingId: binding.id, storyboardVersion: binding.storyboardVersion, approvedBy, approvedAt,
      },
    }
  }
  /**
   * 记录导出请求。同一授权、同一绑定版本或存在未失败原任务时只复用原任务；
   * 状态未知绝不重导；只有已知失败后凭新的明确授权才允许新任务。
   */
  requestExport(authorization: ExportAuthorization, options: { readonly taskId?: string } = {}): RequestExportResult {
    if (!authorization || authorization.scope !== VIDEO_EXPORT_SCOPE || !nonEmpty(authorization.id) || !nonEmpty(authorization.bindingId) || !nonEmpty(authorization.storyboardVersion)) {
      return { ok: false, code: 'export-not-approved', message: '缺少针对本次作品版本的明确导出授权。' }
    }
    const verification = this.linkable()
    if (!verification) return { ok: false, code: 'adapter-not-ready', message: this.adapterNotReady() }
    const binding = this.bindings.get(authorization.bindingId)
    if (!binding) return { ok: false, code: 'binding-not-found', message: '未找到工程绑定，不创建导出任务。' }
    if (binding.status !== 'active') return { ok: false, code: 'project-needs-relocation', message: binding.statusReason ?? '工程已移走，请先核实原身份并重定位。' }
    if (binding.verificationFingerprint !== verification.fingerprint) return { ok: false, code: 'binding-needs-review', message: '插件已升级或环境变化，请重新核验并绑定后再导出。' }
    if (binding.storyboardVersion !== authorization.storyboardVersion) return { ok: false, code: 'export-authorization-stale', message: '导出授权与当前绑定版本不一致，请重新确认并授权。' }
    if (!binding.draftReadback?.verified) return { ok: false, code: 'draft-readback-required', message: '尚未核对插件草稿回读，暂不导出。' }
    const mappedId = this.authTasks.get(authorization.id)
    const mapped = mappedId ? this.tasks.get(mappedId) : undefined
    if (mapped) return { ok: true, created: false, reused: true, taskId: mapped.id, task: mapped, message: '本次授权已有导出任务，复用原任务，不重复导出。' }
    const existing = [...this.tasks.values()].reverse().find((task) => task.bindingId === binding.id && task.storyboardVersion === binding.storyboardVersion)
    if (existing && existing.status !== 'failed') {
      this.authTasks.set(authorization.id, existing.id)
      return {
        ok: true, created: false, reused: true, taskId: existing.id, task: existing,
        message: existing.status === 'unknown' ? '原任务状态未知：复用原任务核对，不重新导出。' : '该版本已有导出任务，复用原任务，不重复导出。',
      }
    }
    const suppliedId = options.taskId?.trim()
    const taskId = suppliedId || `export-task-${this.taskSeq + 1}`
    if (this.tasks.has(taskId)) return { ok: false, code: 'duplicate-task-id', message: '导出任务 ID 已存在，拒绝重复登记。' }
    if (!suppliedId) this.taskSeq += 1
    const now = this.now()
    const readback = binding.draftReadback
    const task: ExportTask = {
      id: taskId, bindingId: binding.id, spaceId: this.spaceId, pluginId: binding.pluginId, pluginVersion: binding.pluginVersion,
      verificationFingerprint: binding.verificationFingerprint, pluginProjectId: binding.pluginProjectId, subWorkId: binding.subWorkId,
      sessionRef: binding.sessionRef, storyboardVersion: binding.storyboardVersion, targetFormat: binding.targetFormat,
      authorizedRoots: [...binding.authorizedRoots], status: 'requested', statusNote: '已记录导出请求，尚未排队或执行。',
      createdAt: now, updatedAt: now,
      stages: {
        'draft-readback': { recorded: true, at: readback.at, receiptId: readback.receiptId, detail: readback.detail },
        'export-request': { recorded: true, at: now, receiptId: null, detail: `已记录导出请求（任务 ${taskId}）；尚未排队或执行。` },
        queued: emptyStage(), running: emptyStage(), failed: emptyStage(), succeeded: emptyStage(),
      },
      deliverable: null, history: [{ status: 'requested', at: now, receiptId: null, detail: '已记录导出请求。' }],
    }
    this.tasks.set(taskId, task)
    this.authTasks.set(authorization.id, taskId)
    this.bindings.set(binding.id, { ...binding, exportTaskIds: [...binding.exportTaskIds, taskId], updatedAt: now })
    return { ok: true, created: true, reused: false, taskId, task, message: '已记录导出请求；尚未排队、执行或成功。' }
  }
  getTask(taskId: string): ExportTask | null { return this.tasks.get(taskId) ?? null }
  listTasks(): readonly ExportTask[] { return [...this.tasks.values()] }
  getDeliverable(taskId: string): VideoDeliverable | null { return this.deliverables.get(taskId) ?? null }
  listDeliverables(): readonly VideoDeliverable[] { return [...this.deliverables.values()] }
  getSimulatedEvidence(): readonly SimulatedEvidence[] { return [...this.simulatedEvidence] }
  getRejectedReceipts(): readonly RejectedReceipt[] { return [...this.rejectedReceipts] }
  /** 状态未知时只返回「核对原任务」的提示，不创建新任务。 */
  inspectOriginalTask(taskId: string): { readonly ok: boolean; readonly taskId: string; readonly status: ExportTaskStatus | null; readonly action: 'query-original-task' | 'none'; readonly message: string } {
    const task = this.tasks.get(taskId)
    if (!task) return { ok: false, taskId, status: null, action: 'none', message: '未找到原任务；不猜测任务状态，也不新建导出。' }
    return { ok: true, taskId, status: task.status, action: 'query-original-task', message: task.status === 'unknown' ? '状态未知：先核对原任务，不重新导出。' : '仅查看原任务，不新建导出。' }
  }
  private reject(receiptId: string, code: ReceiptFailureCode, message: string): { readonly ok: false; readonly code: ReceiptFailureCode; readonly message: string } {
    this.rejectedReceipts.push({ receiptId, code, message, at: this.now() })
    return { ok: false, code, message }
  }
  async applyReceipt(receipt: PluginReceipt): Promise<ReceiptResult> {
    if (!receipt || typeof receipt !== 'object' || !nonEmpty(receipt.receiptId)) return this.reject('', 'invalid-receipt', '回执缺少有效回执 ID。')
    if (receipt.kind === 'draft-readback') return this.applyDraftReadback(receipt)
    if (receipt.kind === 'export-status') return this.applyExportStatus(receipt)
    // 运行时防御未知 kind；此时 TS 已把闭包联合收窄为 never，不能再直接读 receiptId。
    const unknownKind: unknown = (receipt as { readonly kind?: unknown }).kind
    return this.reject('', 'invalid-receipt', `未知的回执类型：${String(unknownKind)}`)
  }
  private applyDraftReadback(receipt: DraftReadbackReceipt): ReceiptResult {
    if (this.seenReceiptIds.has(receipt.receiptId)) {
      return { ok: true, kind: 'draft-readback', status: null, deliverable: null, simulated: receipt.simulated === true, ignored: true, message: '重复草稿回读回执已忽略。' }
    }
    const binding = [...this.bindings.values()].find((item) => item.spaceId === receipt.spaceId && item.pluginId === receipt.pluginId && item.pluginProjectId === receipt.pluginProjectId && item.subWorkId === receipt.subWorkId)
    if (!binding) return this.reject(receipt.receiptId, 'binding-not-found', '草稿回读不属于任何已绑定工程与子作品。')
    if (receipt.storyboardVersion !== binding.storyboardVersion) return this.reject(receipt.receiptId, 'wrong-version-receipt', '草稿回读的分镜版本与当前绑定版本不一致。')
    if (receipt.readbackDigest !== binding.storyboardVersion) return this.reject(receipt.receiptId, 'draft-readback-mismatch', '插件回读的草稿摘要与已确认分镜版本不一致。')
    this.seenReceiptIds.add(receipt.receiptId)
    if (receipt.simulated === true) {
      this.simulatedEvidence.push({ receiptId: receipt.receiptId, kind: 'draft-readback', status: 'readback', taskId: null, bindingId: binding.id, receivedAt: receipt.receivedAt, detail: '模拟草稿回读，不计入核验证据。' })
      return { ok: true, kind: 'draft-readback', status: null, deliverable: null, simulated: true, ignored: false, message: '模拟草稿回读只记模拟证据，不用于核验。' }
    }
    const readback: DraftReadbackRecord = { verified: true, receiptId: receipt.receiptId, at: receipt.receivedAt, detail: `插件草稿回读与已确认分镜版本 ${binding.storyboardVersion} 一致。` }
    this.bindings.set(binding.id, { ...binding, draftReadback: readback, updatedAt: this.now() })
    for (const task of this.tasks.values()) {
      if (task.bindingId !== binding.id || task.storyboardVersion !== binding.storyboardVersion || task.stages['draft-readback'].recorded) continue
      this.tasks.set(task.id, {
        ...task, updatedAt: this.now(),
        stages: { ...task.stages, 'draft-readback': { recorded: true, at: receipt.receivedAt, receiptId: receipt.receiptId, detail: readback.detail } },
      })
    }
    return { ok: true, kind: 'draft-readback', status: null, deliverable: null, simulated: false, ignored: false, message: '草稿回读已核对，与已确认分镜版本一致。' }
  }
  private async applyExportStatus(receipt: ExportStatusReceipt): Promise<ReceiptResult> {
    if (!nonEmpty(receipt.taskId)) return this.reject(receipt.receiptId, 'invalid-receipt', '导出状态回执缺少任务 ID。')
    const task = this.tasks.get(receipt.taskId)
    if (this.seenReceiptIds.has(receipt.receiptId)) {
      return { ok: true, kind: 'export-status', status: task?.status ?? null, deliverable: task?.deliverable ?? null, simulated: receipt.simulated === true, ignored: true, message: '重复回执已忽略。' }
    }
    if (!task) return this.reject(receipt.receiptId, 'unknown-task', '回执的任务 ID 不属于本登记表，不改变任何任务状态。')
    if (task.pluginId !== receipt.pluginId || task.spaceId !== receipt.spaceId || task.pluginProjectId !== receipt.pluginProjectId || task.subWorkId !== receipt.subWorkId) {
      return this.reject(receipt.receiptId, 'wrong-work-receipt', '回执的插件、空间、工程或子作品与任务不一致，拒绝登记。')
    }
    if (task.storyboardVersion !== receipt.storyboardVersion) return this.reject(receipt.receiptId, 'wrong-version-receipt', '回执的分镜版本与本次任务不一致，拒绝登记。')
    if (!['queued', 'running', 'failed', 'succeeded', 'unknown'].includes(receipt.status)) return this.reject(receipt.receiptId, 'invalid-receipt', `未知的导出状态：${String(receipt.status)}`)
    if (receipt.simulated === true) {
      this.seenReceiptIds.add(receipt.receiptId)
      this.simulatedEvidence.push({
        receiptId: receipt.receiptId, kind: 'export-status', status: receipt.status, taskId: task.id,
        bindingId: task.bindingId, receivedAt: receipt.receivedAt, detail: `模拟回执（${receipt.status}），不登记成片、不改变真实任务状态。`,
      })
      return { ok: true, kind: 'export-status', status: task.status, deliverable: task.deliverable, simulated: true, ignored: false, message: '模拟回执只记模拟证据，不登记成片。' }
    }
    this.seenReceiptIds.add(receipt.receiptId)
    const now = this.now()
    const terminal = task.status === 'succeeded' || task.status === 'failed'
    const commit = (next: ExportTask, status: ExportTaskStatus, detail: string): ReceiptResult => {
      const updated: ExportTask = { ...next, status, updatedAt: now, history: [...task.history, { status, at: now, receiptId: receipt.receiptId, detail }] }
      this.tasks.set(task.id, updated)
      return { ok: true, kind: 'export-status', status: updated.status, deliverable: updated.deliverable, simulated: false, ignored: false, message: detail }
    }
    const ignored = (message: string): ReceiptResult => ({ ok: true, kind: 'export-status', status: task.status, deliverable: task.deliverable, simulated: false, ignored: true, message })
    if (receipt.status === 'unknown') {
      if (terminal) return ignored('任务已终结，忽略迟到的未知状态回执。')
      const detail = '插件状态未知：先核对原任务，不重新导出。'
      return commit({ ...task, status: 'unknown', statusNote: detail }, 'unknown', detail)
    }
    if (receipt.status === 'queued') {
      if (task.status !== 'requested' && task.status !== 'unknown') return ignored('排队回执落后于当前任务状态，已忽略。')
      const detail = '插件已排队，尚未执行。'
      return commit({ ...task, status: 'queued', statusNote: detail, stages: { ...task.stages, queued: { recorded: true, at: receipt.receivedAt, receiptId: receipt.receiptId, detail } } }, 'queued', detail)
    }
    if (receipt.status === 'running') {
      if (task.status !== 'requested' && task.status !== 'queued' && task.status !== 'unknown') return ignored('执行回执落后于当前任务状态或重复，已忽略。')
      const detail = '插件正在执行导出，尚未成功。'
      return commit({ ...task, status: 'running', statusNote: detail, stages: { ...task.stages, running: { recorded: true, at: receipt.receivedAt, receiptId: receipt.receiptId, detail } } }, 'running', detail)
    }
    if (receipt.status === 'failed') {
      if (terminal) return ignored('任务已终结，忽略迟到的失败回执。')
      const detail = `导出失败：${receipt.error?.trim() || '插件未提供失败原因'}`
      return commit({ ...task, status: 'failed', statusNote: detail, stages: { ...task.stages, failed: { recorded: true, at: receipt.receivedAt, receiptId: receipt.receiptId, detail } } }, 'failed', detail)
    }
    if (terminal) return ignored('任务已终结，忽略迟到的成功回执。')
    // status === 'succeeded'：必须核对文件存在、获准可读、非空、符合目标格式后才登记成片。
    let deliverable: VideoDeliverable | null = null
    let failure: string | null = null
    if (!receipt.file) failure = '插件报告成功但未提供成片文件'
    else if (receipt.file.format !== task.targetFormat) failure = `成片格式 ${receipt.file.format} 与目标格式 ${task.targetFormat} 不一致`
    else if (!this.fileProbe) failure = '未提供文件回读入口，无法核验成片文件'
    else {
      const check = await inspectVideoFile(this.fileProbe, { filePath: receipt.file.path, targetFormat: task.targetFormat, authorizedRoots: task.authorizedRoots })
      if (check.ok) {
        deliverable = {
          id: digest('deliverable', { taskId: task.id, bindingId: task.bindingId, filePath: check.resolvedPath, storyboardVersion: task.storyboardVersion }),
          taskId: task.id, bindingId: task.bindingId, storyboardVersion: task.storyboardVersion,
          pluginProjectId: task.pluginProjectId, subWorkId: task.subWorkId, filePath: check.resolvedPath,
          format: check.format, byteSize: check.byteSize, registeredAt: receipt.receivedAt, openable: true, evidence: 'plugin-success-receipt+file-readback',
        }
      } else failure = `文件核验未通过（${check.code}）：${check.message}`
    }
    if (deliverable) {
      const detail = '插件成功回执匹配本次版本，且文件回读通过，已登记可打开成片。'
      this.deliverables.set(task.id, deliverable)
      const updated: ExportTask = {
        ...task, status: 'succeeded', statusNote: detail, deliverable,
        stages: { ...task.stages, succeeded: { recorded: true, at: receipt.receivedAt, receiptId: receipt.receiptId, detail: `文件回读通过：${deliverable.format}，${deliverable.byteSize} 字节。` } },
      }
      return commit(updated, 'succeeded', detail)
    }
    const detail = `插件报告成功但未登记成片：${failure}`
    const updated: ExportTask = {
      ...task, status: 'unverified', statusNote: detail, deliverable: null,
      stages: { ...task.stages, succeeded: { recorded: true, at: receipt.receivedAt, receiptId: receipt.receiptId, detail } },
    }
    return commit(updated, 'unverified', detail)
  }
}
