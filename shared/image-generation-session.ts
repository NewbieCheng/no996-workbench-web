/**
 * P4-19 单张确认、逐张采纳与详情页合成状态机（纯内存，无外部副作用）。
 */

import { CODEX_IMAGE_TOOL_NAME } from './codex-image-receipt.ts'
import { DEFAULT_IMAGE_COST_NOTICE, type Result, pass, fail, isRecord, type ImageProPageId } from './image-generation-contract.ts'
import {
  validateImagePlan, type ImageReference, type ValidatedImagePlan, type ImageTargetPlan,
} from './image-generation-plan.ts'
import {
  verifyImageReceiptForTarget, type VerifiedImage, type ImageRoundRecords, type ImageAttachmentReadback,
} from './image-generation-verification.ts'

// ── 4. 单张确认、逐张采纳与详情页合成状态机 ──────────────────────────────────

export type ImageTargetStatus =
  | 'idle' | 'previewed' | 'confirmed' | 'submitted' | 'verified' | 'adopted'
  | 'failed' | 'cancelled' | 'timeout' | 'unknown'
export type ImageSessionStage = 'plan-review' | 'ready' | 'in-progress' | 'compose-review' | 'completed'
export interface ImageTargetPreview {
  readonly page: ImageProPageId
  readonly targetId: string
  readonly index: number | null
  readonly label: string
  readonly prompt: string
  readonly references: readonly ImageReference[]
  readonly size: string
  readonly width: number
  readonly height: number
  readonly costNotice: string
  readonly revision: number
  readonly composed: false
}
export interface ImageTargetConfirmation {
  readonly token: string
  readonly targetId: string
  readonly revision: number
  readonly fingerprint: string
  readonly page: ImageProPageId
}
export interface ImageToolRequest {
  readonly requestId: string
  readonly spaceId: string
  readonly projectId: string
  readonly page: ImageProPageId
  readonly targetId: string
  readonly index: number | null
  readonly revision: number
  readonly attempt: number
  readonly turnId: string
  readonly toolName: typeof CODEX_IMAGE_TOOL_NAME
  readonly toolCallId: string
  readonly prompt: string
  readonly size: string
  readonly references: readonly ImageReference[]
}
export interface AdoptedImage {
  readonly targetId: string
  readonly index: number | null
  readonly revision: number
  readonly verificationId: string
  readonly attachmentId: string
  readonly mediaType: string
  readonly bytes: number
  readonly width: number
  readonly height: number
  readonly size: string
}
export interface ImageCompositionPreview {
  readonly page: 'detail-page'
  readonly revision: number
  readonly screenCount: number
  readonly screens: readonly AdoptedImage[]
  readonly width: number
  readonly height: number
  readonly composed: false
  readonly originalsPreserved: true
}
export interface ImageCompositionConfirmation {
  readonly token: string
  readonly revision: number
  readonly adoptionFingerprint: string
}
export interface ImageCompositionVersion {
  readonly version: number
  readonly page: 'detail-page'
  readonly revision: number
  readonly screenCount: number
  readonly targetIds: readonly string[]
  readonly attachmentIds: readonly string[]
  readonly width: number
  readonly height: number
  readonly originalsPreserved: true
}
export interface ImageTargetSnapshot {
  readonly targetId: string
  readonly index: number | null
  readonly label: string
  readonly status: ImageTargetStatus
  readonly previewed: boolean
  readonly resultPreviewed: boolean
  readonly attempts: number
  readonly submissionStatus: 'submitted' | 'failed' | 'cancelled' | 'timeout' | 'unknown' | null
  readonly failure: { readonly code: string; readonly message: string } | null
  readonly verified: VerifiedImage | null
  readonly adopted: boolean
}
export interface ImageSessionSnapshot {
  readonly spaceId: string
  readonly projectId: string
  readonly page: ImageProPageId
  readonly stage: ImageSessionStage
  readonly revision: number
  readonly plan: ValidatedImagePlan
  readonly planApprovedRevision: number | null
  readonly currentTargetId: string | null
  readonly targets: readonly ImageTargetSnapshot[]
  readonly adoptedCount: number
  readonly screenCount: number
  readonly composeReady: boolean
  readonly compositionConfirmed: boolean
  readonly compositionVersions: readonly ImageCompositionVersion[]
  readonly requestCount: number
}
export interface CreateImageSessionInput {
  readonly spaceId: string
  readonly projectId: string
  readonly plan: unknown
  readonly revision?: number
  readonly existingCompositionVersion?: number
  readonly costNotice?: string
}
export interface ImageGenerationSession {
  readonly spaceId: string
  readonly projectId: string
  readonly page: ImageProPageId
  snapshot(): ImageSessionSnapshot
  approveTextPlan(expectedRevision: number): Result<ImageSessionSnapshot>
  previewTarget(targetId: string, expectedRevision: number): Result<ImageTargetPreview>
  confirmTarget(targetId: string, expectedRevision: number): Result<ImageTargetConfirmation>
  submitTarget(targetId: string, confirmationToken: string): Result<ImageToolRequest>
  verifyTargetResult(targetId: string, round: ImageRoundRecords, attachment: ImageAttachmentReadback | null): Result<VerifiedImage>
  previewGeneratedImage(targetId: string): Result<VerifiedImage>
  adoptTarget(targetId: string): Result<AdoptedImage>
  /** 详情页全部采纳后可退回重做指定一屏；其余已采纳分屏的附件与修订保持不变。 */
  redoAdoptedScreen(targetId: string, expectedRevision: number): Result<ImageSessionSnapshot>
  cancelTarget(targetId: string): Result<ImageSessionSnapshot>
  recordTargetFailure(targetId: string, kind?: 'failed' | 'timeout' | 'unknown', message?: string): Result<ImageSessionSnapshot>
  retryTarget(targetId: string, expectedRevision: number, options?: { readonly afterUncertain?: boolean }): Result<ImageSessionSnapshot>
  revisePlan(nextPlan: unknown): Result<ImageSessionSnapshot>
  previewComposition(order?: readonly string[]): Result<ImageCompositionPreview>
  confirmComposition(expectedRevision: number): Result<ImageCompositionConfirmation>
  composeDetailPage(confirmationToken: string, options?: { readonly fail?: boolean }): Result<ImageCompositionVersion>
  requests(): readonly ImageToolRequest[]
  adoptions(): readonly AdoptedImage[]
  compositionVersions(): readonly ImageCompositionVersion[]
}

interface TargetState {
  readonly plan: ImageTargetPlan
  status: ImageTargetStatus
  previewed: boolean
  resultPreviewed: boolean
  attempts: number
  confirmation: { readonly token: string; readonly revision: number; readonly fingerprint: string } | null
  submission: { readonly request: ImageToolRequest; status: 'submitted' | 'failed' | 'cancelled' | 'timeout' | 'unknown' } | null
  verified: VerifiedImage | null
  failure: { readonly code: string; readonly message: string } | null
  adopted: AdoptedImage | null
}
interface CompositionConfirmation {
  readonly token: string
  readonly revision: number
  readonly adoptionFingerprint: string
}

export function createImageGenerationSession(input: CreateImageSessionInput): Result<ImageGenerationSession> {
  if (!isRecord(input)) return fail('INVALID_SESSION', '会话参数必须是对象')
  const spaceId = typeof input.spaceId === 'string' ? input.spaceId.trim() : ''
  const projectId = typeof input.projectId === 'string' ? input.projectId.trim() : ''
  if (!spaceId || !projectId) return fail('INVALID_SESSION', '会话必须绑定当前空间与作品')
  const initialRevision = input.revision ?? 1
  const existingCompositionVersion = input.existingCompositionVersion ?? 0
  if (!Number.isSafeInteger(initialRevision) || initialRevision < 1) return fail('INVALID_SESSION', '修订号必须为正整数')
  if (!Number.isSafeInteger(existingCompositionVersion) || existingCompositionVersion < 0) {
    return fail('INVALID_SESSION', '既有合成版本号必须为非负整数')
  }
  const validated = validateImagePlan({ ...(isRecord(input.plan) ? input.plan : {}), spaceId })
  if (!validated.ok) return validated
  const costNotice = typeof input.costNotice === 'string' && input.costNotice.trim()
    ? input.costNotice.trim().slice(0, 500) : DEFAULT_IMAGE_COST_NOTICE
  const sessionKey = `${spaceId}|${projectId}|${validated.value.page}`
  let plan: ValidatedImagePlan = validated.value
  let revision = initialRevision
  let stage: ImageSessionStage = 'plan-review'
  let planApprovedRevision: number | null = null
  let confirmationCounter = 0
  let compositionCounter = 0
  let compositionConfirmation: CompositionConfirmation | null = null
  const requests: ImageToolRequest[] = []
  const adoptions: AdoptedImage[] = []
  const versions: ImageCompositionVersion[] = []
  const freshTargets = (value: ValidatedImagePlan): TargetState[] => value.targets.map((target) => ({
    plan: target, status: 'idle', previewed: false, resultPreviewed: false, attempts: 0,
    confirmation: null, submission: null, verified: null, failure: null, adopted: null,
  }))
  let targets: TargetState[] = freshTargets(plan)

  const currentTarget = (): TargetState | null => {
    if (stage === 'plan-review' || stage === 'compose-review' || stage === 'completed') return null
    return targets.find((target) => target.status !== 'adopted') ?? null
  }
  const locate = (targetId: string): Result<TargetState> => {
    const target = targets.find((candidate) => candidate.plan.targetId === targetId)
    if (!target) return fail('UNKNOWN_TARGET', `未知目标：${targetId}`)
    const current = currentTarget()
    if (!current) return fail('NO_ACTIVE_TARGET', '当前阶段没有可操作的单张目标')
    if (current !== target) return fail('NOT_CURRENT_TARGET', `当前只允许操作 ${current.plan.targetId}，不能跳过或并行处理其他单张`)
    return pass(target)
  }
  const targetFingerprint = (target: TargetState, rev: number): string =>
    JSON.stringify([rev, plan.size, target.plan, plan.references, target.plan.targetId])
  const targetPreview = (target: TargetState): ImageTargetPreview => Object.freeze({
    page: plan.page, targetId: target.plan.targetId, index: target.plan.index, label: target.plan.label,
    prompt: target.plan.prompt, references: plan.references, size: target.plan.size, width: target.plan.width, height: target.plan.height,
    costNotice, revision, composed: false as const,
  })
  const snapshot = (): ImageSessionSnapshot => Object.freeze({
    spaceId, projectId, page: plan.page, stage, revision, plan, planApprovedRevision,
    currentTargetId: currentTarget()?.plan.targetId ?? null,
    targets: Object.freeze(targets.map((target) => Object.freeze({
      targetId: target.plan.targetId, index: target.plan.index, label: target.plan.label, status: target.status,
      previewed: target.previewed, resultPreviewed: target.resultPreviewed, attempts: target.attempts,
      submissionStatus: target.submission?.status ?? null, failure: target.failure, verified: target.verified,
      adopted: target.adopted !== null,
    }))),
    adoptedCount: targets.filter((target) => target.status === 'adopted').length,
    screenCount: targets.length,
    composeReady: stage === 'compose-review',
    compositionConfirmed: compositionConfirmation !== null,
    compositionVersions: Object.freeze(versions.map((version) => Object.freeze({
      ...version, targetIds: Object.freeze([...version.targetIds]), attachmentIds: Object.freeze([...version.attachmentIds]),
    }))),
    requestCount: requests.length,
  })
  const requireRevision = (expectedRevision: number): Result<number> =>
    expectedRevision === revision ? pass(revision) : fail('REVISION_MISMATCH', `当前修订为 ${revision}，请按最新方案重新确认`)
  const requireApproved = (): Result<true> =>
    planApprovedRevision === revision && stage !== 'plan-review'
      ? pass(true) : fail('TEXT_PLAN_NOT_APPROVED', '请先审核并确认当前修订的文字方案')
  const requireDetail = (): Result<true> =>
    plan.page === 'detail-page' ? pass(true) : fail('NOT_DETAIL_PAGE', '只有详情页需要逐屏采纳与合成')

  const collectCompose = (): Result<{ screens: AdoptedImage[]; width: number; height: number }> => {
    const detail = requireDetail()
    if (!detail.ok) return detail
    if (stage !== 'compose-review') return fail('SCREENS_NOT_ADOPTED', '须先按顺序逐张采纳全部详情页分屏')
    const screens: AdoptedImage[] = []
    for (let i = 0; i < targets.length; i += 1) {
      const target = targets[i]
      if (target.plan.index !== i + 1) return fail('SCREEN_ORDER_INVALID', '分屏编号不连续')
      if (target.status !== 'adopted' || !target.adopted) return fail('SCREENS_MISSING', `缺少第 ${i + 1} 屏的已采纳图片`)
      screens.push(target.adopted)
    }
    const first = screens[0]
    if (!first) return fail('SCREENS_MISSING', '详情页没有可合成分屏')
    if (screens.some((screen) => screen.width !== first.width || screen.height !== first.height)) {
      return fail('SIZE_CONFLICT', '分屏尺寸不一致，无法合成；已保留各单张与旧版本')
    }
    return pass({ screens, width: first.width, height: first.height })
  }
  const adoptionFingerprintOf = (screens: readonly AdoptedImage[]): string =>
    screens.map((screen) => `${screen.targetId}:${screen.verificationId}:${screen.attachmentId}`).join('|')

  const session: ImageGenerationSession = {
    spaceId, projectId, page: plan.page,
    snapshot,
    approveTextPlan(expectedRevision) {
      if (stage !== 'plan-review') return fail('PLAN_ALREADY_APPROVED', '当前文字方案已审核，如需修改请提交新修订')
      const rev = requireRevision(expectedRevision)
      if (!rev.ok) return rev
      stage = 'ready'
      planApprovedRevision = revision
      return pass(snapshot())
    },
    previewTarget(targetId, expectedRevision) {
      const rev = requireRevision(expectedRevision)
      if (!rev.ok) return rev
      const approved = requireApproved()
      if (!approved.ok) return approved
      const located = locate(targetId)
      if (!located.ok) return located
      const target = located.value
      if (target.status !== 'idle' && target.status !== 'previewed') {
        return fail('TARGET_NOT_PREVIEWABLE', `当前状态 ${target.status} 不允许重新预览`)
      }
      target.previewed = true
      target.status = 'previewed'
      return pass(targetPreview(target))
    },
    confirmTarget(targetId, expectedRevision) {
      const rev = requireRevision(expectedRevision)
      if (!rev.ok) return rev
      const approved = requireApproved()
      if (!approved.ok) return approved
      const located = locate(targetId)
      if (!located.ok) return located
      const target = located.value
      if (target.status === 'confirmed' && target.confirmation && target.confirmation.revision === revision) {
        return pass(Object.freeze({ ...target.confirmation, targetId, page: plan.page }))
      }
      if (target.status !== 'previewed' || !target.previewed) {
        return fail('TARGET_NOT_PREVIEWED', '须先预览当前单张的目标、提示、参考、尺寸与费用提示')
      }
      confirmationCounter += 1
      const fingerprint = targetFingerprint(target, revision)
      target.confirmation = Object.freeze({
        token: `img-confirm:${sessionKey}:r${revision}:${targetId}:${confirmationCounter}`, revision, fingerprint,
      })
      target.status = 'confirmed'
      return pass(Object.freeze({ ...target.confirmation, targetId, page: plan.page }))
    },
    submitTarget(targetId, confirmationToken) {
      const approved = requireApproved()
      if (!approved.ok) return approved
      const located = locate(targetId)
      if (!located.ok) return located
      const target = located.value
      if (target.status === 'submitted' || target.submission !== null) {
        return fail('ALREADY_SUBMITTED', '当前单张已提交，重复点击不会再次调用工具')
      }
      if (target.status !== 'confirmed' || !target.confirmation) {
        return fail('CONFIRMATION_REQUIRED', '请先确认当前单张，确认只授权当前一张')
      }
      if (confirmationToken !== target.confirmation.token) {
        return fail('INVALID_CONFIRMATION', '确认令牌无效，不能用于当前单张')
      }
      if (target.confirmation.revision !== revision || target.confirmation.fingerprint !== targetFingerprint(target, revision)) {
        return fail('CONFIRMATION_STALE', '方案、参数或素材已变化，请重新确认')
      }
      const attempt = target.attempts + 1
      const requestId = `imgreq:${sessionKey}:r${revision}:${targetId}:a${attempt}`
      const request: ImageToolRequest = Object.freeze({
        requestId, spaceId, projectId, page: plan.page, targetId, index: target.plan.index, revision, attempt,
        turnId: `turn:${requestId}`, toolName: CODEX_IMAGE_TOOL_NAME, toolCallId: `call:${requestId}`,
        prompt: target.plan.prompt, size: target.plan.size, references: plan.references,
      })
      target.attempts = attempt
      target.confirmation = null
      target.submission = { request, status: 'submitted' }
      target.status = 'submitted'
      target.failure = null
      target.verified = null
      target.previewed = false
      target.resultPreviewed = false
      stage = 'in-progress'
      requests.push(request)
      return pass(request)
    },
    verifyTargetResult(targetId, round, attachment) {
      const located = locate(targetId)
      if (!located.ok) return located
      const target = located.value
      if (target.status !== 'submitted' || !target.submission || target.submission.status !== 'submitted') {
        return fail('TARGET_NOT_SUBMITTED', '当前单张没有等待核验的已提交请求')
      }
      const request = target.submission.request
      const verified = verifyImageReceiptForTarget({ request, round, attachment })
      if (!verified.ok) {
        target.status = 'failed'
        target.submission.status = 'failed'
        target.failure = Object.freeze({ code: verified.code, message: verified.message })
        target.verified = null
        target.resultPreviewed = false
        return verified
      }
      target.verified = verified.value
      target.status = 'verified'
      target.resultPreviewed = false
      target.failure = null
      return verified
    },
    previewGeneratedImage(targetId) {
      const located = locate(targetId)
      if (!located.ok) return located
      const target = located.value
      if (target.status !== 'verified' || !target.verified) return fail('NO_VERIFIED_RESULT', '没有通过核验的当前单张可预览')
      target.resultPreviewed = true
      return pass(target.verified)
    },
    adoptTarget(targetId) {
      const located = locate(targetId)
      if (!located.ok) return located
      const target = located.value
      if (target.status !== 'verified' || !target.verified) return fail('NO_VERIFIED_RESULT', '没有通过核验的当前单张可采纳')
      if (!target.resultPreviewed) return fail('RESULT_NOT_PREVIEWED', '请先预览已核验的单张，再单独采纳')
      const verified = target.verified
      const adopted: AdoptedImage = Object.freeze({
        targetId: verified.targetId, index: verified.index, revision: verified.revision,
        verificationId: verified.verificationId, attachmentId: verified.attachmentId, mediaType: verified.mediaType,
        bytes: verified.bytes, width: verified.width, height: verified.height, size: verified.size,
      })
      target.adopted = adopted
      target.status = 'adopted'
      target.confirmation = null
      adoptions.push(adopted)
      if (plan.page === 'detail-page') {
        stage = targets.every((candidate) => candidate.status === 'adopted') ? 'compose-review' : 'in-progress'
      } else {
        stage = 'completed'
      }
      return pass(adopted)
    },
    redoAdoptedScreen(targetId, expectedRevision) {
      const rev = requireRevision(expectedRevision)
      if (!rev.ok) return rev
      const detail = requireDetail()
      if (!detail.ok) return detail
      if (stage !== 'compose-review') return fail('REDO_NOT_ALLOWED', '只有全部逐张采纳后才可退回重做指定分屏')
      const target = targets.find((candidate) => candidate.plan.targetId === targetId)
      if (!target) return fail('UNKNOWN_TARGET', `未知目标：${targetId}`)
      if (target.status !== 'adopted' || !target.adopted) return fail('REDO_NOT_ALLOWED', '指定分屏尚未采纳，不能退回重做')
      target.status = 'idle'
      target.previewed = false
      target.resultPreviewed = false
      target.confirmation = null
      target.submission = null
      target.verified = null
      target.failure = null
      target.adopted = null
      compositionConfirmation = null
      stage = 'in-progress'
      return pass(snapshot())
    },
    cancelTarget(targetId) {
      const located = locate(targetId)
      if (!located.ok) return located
      const target = located.value
      if (target.status === 'cancelled') return pass(snapshot())
      if (target.status !== 'previewed' && target.status !== 'confirmed' && target.status !== 'submitted') {
        return fail('NOTHING_TO_CANCEL', `当前状态 ${target.status} 无法取消`)
      }
      if (target.status === 'submitted' && target.submission) target.submission.status = 'cancelled'
      target.status = 'cancelled'
      target.confirmation = null
      target.previewed = false
      target.resultPreviewed = false
      target.failure = Object.freeze({ code: 'CANCELLED', message: '用户已取消；不会自动重发或启动下一张' })
      stage = 'in-progress'
      return pass(snapshot())
    },
    recordTargetFailure(targetId, kind = 'failed', message) {
      const located = locate(targetId)
      if (!located.ok) return located
      const target = located.value
      if (target.status !== 'submitted' || !target.submission || target.submission.status !== 'submitted') {
        return fail('TARGET_NOT_SUBMITTED', '当前单张没有等待结果的已提交请求')
      }
      const code = kind === 'timeout' ? 'ATTEMPT_TIMEOUT' : kind === 'unknown' ? 'RECEIPT_UNCERTAIN' : 'TOOL_FAILED'
      const fallback = kind === 'timeout' ? '本次请求超时；不会自动重发或续跑下一张，请先核对原请求'
        : kind === 'unknown' ? '回执不明；不会自动重发或切换服务，请先核对原请求'
        : '本次生图失败；只允许用户手动重试当前这一张'
      target.submission.status = kind
      target.status = kind
      target.failure = Object.freeze({ code, message: typeof message === 'string' && message.trim() ? message.trim().slice(0, 300) : fallback })
      return pass(snapshot())
    },
    retryTarget(targetId, expectedRevision, options) {
      const rev = requireRevision(expectedRevision)
      if (!rev.ok) return rev
      const approved = requireApproved()
      if (!approved.ok) return approved
      const located = locate(targetId)
      if (!located.ok) return located
      const target = located.value
      if (target.status !== 'failed' && target.status !== 'cancelled' && target.status !== 'timeout' && target.status !== 'unknown') {
        return fail('RETRY_NOT_ALLOWED', '只有失败、取消或结果不明的当前单张可以手动重试')
      }
      if ((target.status === 'timeout' || target.status === 'unknown') && options?.afterUncertain !== true) {
        return fail('RECONCILE_REQUIRED', '超时或回执不明须先核对原请求，确认无结果后再由用户显式重试')
      }
      target.status = 'idle'
      target.previewed = false
      target.resultPreviewed = false
      target.confirmation = null
      target.submission = null
      target.verified = null
      target.failure = null
      target.adopted = null
      stage = 'in-progress'
      return pass(snapshot())
    },
    revisePlan(nextPlan) {
      const next = validateImagePlan({ ...(isRecord(nextPlan) ? nextPlan : {}), spaceId })
      if (!next.ok) return next
      if (next.value.page !== plan.page) return fail('PAGE_CHANGE_NOT_ALLOWED', '不能在会话中切换专业页；请新建对应专业页入口')
      revision += 1
      plan = next.value
      targets = freshTargets(plan)
      planApprovedRevision = null
      stage = 'plan-review'
      compositionConfirmation = null
      confirmationCounter = 0
      compositionCounter = 0
      return pass(snapshot())
    },
    previewComposition(order) {
      const collected = collectCompose()
      if (!collected.ok) return collected
      const expectedOrder = targets.map((target) => target.plan.targetId)
      if (order !== undefined && (order.length !== expectedOrder.length || order.some((id, i) => id !== expectedOrder[i]))) {
        return fail('COMPOSITION_ORDER_MISMATCH', '合成预览必须按已确认采纳的顺序 1→N 排列')
      }
      return pass(Object.freeze({
        page: 'detail-page', revision, screenCount: collected.value.screens.length, screens: Object.freeze([...collected.value.screens]),
        width: collected.value.width, height: collected.value.height, composed: false as const, originalsPreserved: true as const,
      }))
    },
    confirmComposition(expectedRevision) {
      const rev = requireRevision(expectedRevision)
      if (!rev.ok) return rev
      const collected = collectCompose()
      if (!collected.ok) return collected
      const adoptionFingerprint = adoptionFingerprintOf(collected.value.screens)
      if (compositionConfirmation && compositionConfirmation.revision === revision && compositionConfirmation.adoptionFingerprint === adoptionFingerprint) {
        return pass(Object.freeze({ ...compositionConfirmation }))
      }
      compositionCounter += 1
      compositionConfirmation = Object.freeze({
        token: `img-compose:${sessionKey}:r${revision}:${compositionCounter}`, revision, adoptionFingerprint,
      })
      return pass(Object.freeze({ ...compositionConfirmation }))
    },
    composeDetailPage(confirmationToken, options) {
      const collected = collectCompose()
      if (!collected.ok) return collected
      if (!compositionConfirmation) return fail('COMPOSITION_NOT_CONFIRMED', '须在逐张采纳齐全后另行确认合成')
      if (confirmationToken !== compositionConfirmation.token) return fail('INVALID_COMPOSITION_CONFIRMATION', '合成确认令牌无效')
      if (
        compositionConfirmation.revision !== revision ||
        compositionConfirmation.adoptionFingerprint !== adoptionFingerprintOf(collected.value.screens)
      ) return fail('COMPOSITION_CONFIRMATION_STALE', '分屏采纳或修订已变化，请重新确认合成')
      compositionConfirmation = null
      if (options?.fail === true) {
        return fail('COMPOSITION_FAILED', '合成失败：已保留各单张原图与旧版本，未产生新版本')
      }
      const version: ImageCompositionVersion = Object.freeze({
        version: existingCompositionVersion + versions.length + 1, page: 'detail-page', revision,
        screenCount: collected.value.screens.length,
        targetIds: Object.freeze(collected.value.screens.map((screen) => screen.targetId)),
        attachmentIds: Object.freeze(collected.value.screens.map((screen) => screen.attachmentId)),
        width: collected.value.width, height: collected.value.height, originalsPreserved: true as const,
      })
      versions.push(version)
      stage = 'completed'
      return pass(version)
    },
    requests() { return Object.freeze([...requests]) },
    adoptions() { return Object.freeze([...adoptions]) },
    compositionVersions() {
      return Object.freeze(versions.map((version) => Object.freeze({
        ...version, targetIds: Object.freeze([...version.targetIds]), attachmentIds: Object.freeze([...version.attachmentIds]),
      })))
    },
  }
  return pass(Object.freeze(session))
}
