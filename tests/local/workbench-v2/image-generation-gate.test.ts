import assert from 'node:assert/strict'
import test from 'node:test'
import { CODEX_IMAGE_TOOL_NAME, createSimulatedCodexImageReceipt } from '../../../shared/codex-image-receipt.ts'
import { STUDIO_ACTIONS } from '../../../shared/studio-actions.ts'
import {
  DEFAULT_IMAGE_COST_NOTICE,
  IMAGE_PAGE_SPECS,
  IMAGE_PLUGIN_PACKAGE,
  IMAGE_PRO_PAGES,
  createImageGenerationSession,
  createImagePluginAdmissionStore,
  detailScreenTargetId,
  evaluateImagePluginAdmission,
  validateImagePlan,
  verifyImageReceiptForTarget,
  type ImageAttachmentReadback,
  type ImageGenerationSession,
  type ImagePluginObservation,
  type ImageRequestContext,
  type ImageRoundRecords,
  type ImageSessionSnapshot,
} from '../../../shared/image-generation-gate.ts'

const SPACE = 'north'
const PROJECT = 'qing-cup-launch'
const digest = (n: number) => `sha256:${n.toString(16).padStart(64, '0')}`
const digestFor = (targetId: string, attempt = 1) => digest(100 + targetId.length * 10 + attempt)
const ok = <T>(result: { ok: true; value: T } | { ok: false; code: string; message: string }): T => {
  assert.equal(result.ok, true, result.ok ? '' : `${result.code}: ${result.message}`)
  return result.ok ? result.value : (undefined as never)
}
const errCode = (result: { ok: true } | { ok: false; code: string }): string => {
  assert.equal(result.ok, false, 'expected rejection')
  return result.ok ? '' : result.code
}
function observation(spaceId = SPACE, patch: Partial<ImagePluginObservation> = {}): ImagePluginObservation {
  return {
    spaceId,
    installed: true,
    packageName: IMAGE_PLUGIN_PACKAGE,
    packageVersion: '3.4.0',
    enabled: true,
    configScope: 'space',
    tools: [{ name: CODEX_IMAGE_TOOL_NAME, available: true, granted: true }],
    adapter: { id: 'workbench-image', version: '1.0.0', contractVersion: '1', supportedPages: [...IMAGE_PRO_PAGES] },
    receipt: {
      parserVersion: '1', supportsAttachmentId: true, supportsMediaType: true,
      supportsBytes: true, supportsDimensions: true, supportsOwnership: true,
    },
    ...patch,
  }
}

function productRef(id = 'ref-product', patch: Record<string, unknown> = {}) {
  return {
    id, role: 'product', attachmentId: digest(11), mediaType: 'image/png', bytes: 128000,
    width: 1200, height: 1200, authorized: true, readable: true, spaceId: SPACE, ...patch,
  }
}
function posterRef(patch: Record<string, unknown> = {}) {
  return {
    id: 'ref-poster', role: 'original-poster', attachmentId: digest(12), mediaType: 'image/png', bytes: 256000,
    width: 1024, height: 1536, authorized: true, readable: true, spaceId: SPACE, ...patch,
  }
}
function productPlan(patch: Record<string, unknown> = {}) {
  return {
    spaceId: SPACE, page: 'product-images', aiPlan: '极简白底，青杯居中，柔和侧光',
    size: '1024x1024', references: [productRef()],
    productFeatures: '青绿色杯身、可拆洗杯盖', viewpoint: '正面 45 度', ...patch,
  }
}
function posterPlan(patch: Record<string, unknown> = {}) {
  return {
    spaceId: SPACE, page: 'posters', aiPlan: '青杯夏日通勤海报',
    size: '1024x1536', references: [],
    mainTitle: '轻装出发', subtitle: '青杯陪你通勤', layout: '左文右图、底部留白', ratio: '2:3', ...patch,
  }
}
function remakePlan(patch: Record<string, unknown> = {}) {
  return {
    spaceId: SPACE, page: 'poster-remake', aiPlan: '保留原海报构图，只替换促销文案与产品图',
    size: '1024x1024', references: [posterRef()],
    keepItems: ['品牌标志', '原版式'], replaceItems: ['旧主标题', '旧产品图'], ...patch,
  }
}
function detailPlan(count = 5, patch: Record<string, unknown> = {}) {
  return {
    spaceId: SPACE, page: 'detail-page', aiPlan: '五屏青杯详情页，统一浅青色调',
    size: '1024x1536', references: [productRef()],
    screens: Array.from({ length: count }, (_, i) => ({
      index: i + 1, title: `第 ${i + 1} 屏标题`, copy: `第 ${i + 1} 屏文案：青杯可拆洗、轻量随行`,
    })),
    ...patch,
  }
}

function sessionFor(plan: unknown, extra: Record<string, unknown> = {}): ImageGenerationSession {
  return ok(createImageGenerationSession({ spaceId: SPACE, projectId: PROJECT, plan, ...extra }))
}
function approveAndPreview(session: ImageGenerationSession, targetId = 'primary') {
  const revision = session.snapshot().revision
  if (session.snapshot().stage === 'plan-review') ok(session.approveTextPlan(revision))
  const preview = ok(session.previewTarget(targetId, revision))
  return { revision, preview }
}
function approvePreviewConfirm(session: ImageGenerationSession, targetId = 'primary') {
  const { revision } = approveAndPreview(session, targetId)
  const confirmation = ok(session.confirmTarget(targetId, revision))
  return { revision, confirmation }
}
function startAttempt(session: ImageGenerationSession, targetId = 'primary'): ImageRequestContext {
  const { confirmation } = approvePreviewConfirm(session, targetId)
  return ok(session.submitTarget(targetId, confirmation.token))
}

function receiptFor(request: ImageRequestContext, attachmentId: string, patch: Record<string, unknown> = {}) {
  const [width, height] = request.size.split('x').map(Number)
  return {
    requestedModel: 'gpt-image-1', reportedModel: 'gpt-image-1', requestedSize: request.size,
    size: `${width}x${height}`,
    image: { attachmentId, mediaType: 'image/png', bytes: 512000 },
    original: { assetId: `asset-${request.targetId}`, width, height, mediaType: 'image/png', bytes: 512000 },
    ...patch,
  }
}
function roundFor(request: ImageRequestContext, attachmentId: string, patch: Record<string, unknown> = {}): ImageRoundRecords {
  return {
    turnId: request.turnId,
    calls: [{
      id: request.toolCallId, name: CODEX_IMAGE_TOOL_NAME, turnId: request.turnId,
      arguments: { requestId: request.requestId, targetId: request.targetId },
    }],
    results: [{
      toolCallId: request.toolCallId, name: CODEX_IMAGE_TOOL_NAME, turnId: request.turnId,
      result: receiptFor(request, attachmentId, patch),
    }],
  }
}
function attachmentFor(request: ImageRequestContext, attachmentId: string, patch: Partial<ImageAttachmentReadback> = {}): ImageAttachmentReadback {
  const [width, height] = request.size.split('x').map(Number)
  return {
    attachmentId, mediaType: 'image/png', bytes: 512000, width, height, readable: true,
    spaceId: request.spaceId, projectId: request.projectId, targetId: request.targetId,
    revision: request.revision, requestId: request.requestId, ...patch,
  }
}
function completeTarget(session: ImageGenerationSession, targetId = 'primary', attachmentId = digestFor(targetId)) {
  const request = startAttempt(session, targetId)
  const round = roundFor(request, attachmentId)
  const attachment = attachmentFor(request, attachmentId)
  const verified = ok(session.verifyTargetResult(targetId, round, attachment))
  ok(session.previewGeneratedImage(targetId))
  const adopted = ok(session.adoptTarget(targetId))
  return { request, verified, adopted, attachmentId }
}
function snapshot(session: ImageGenerationSession): ImageSessionSnapshot {
  return session.snapshot()
}

// ── 1. 插件准入：按空间、五类状态、变化后重验 ────────────────────────────────

test('插件准入五态：未安装/已停用/仅原生可用/可联动/需复核，且停用保留既有引用', () => {
  const linked = evaluateImagePluginAdmission(observation())
  assert.equal(linked.status, 'linked')
  assert.equal(linked.linked, true)
  assert.equal(linked.newGenerationAllowed, true)
  assert.equal(linked.nativeConversationAvailable, true)
  assert.equal(linked.existingProjectsPreserved, true)
  assert.equal(linked.existingDeliveriesPreserved, true)

  const missing = evaluateImagePluginAdmission(observation(SPACE, { installed: false }))
  assert.equal(missing.status, 'not-installed')
  assert.equal(missing.newGenerationAllowed, false)
  assert.equal(missing.nativeConversationAvailable, false)

  const disabled = evaluateImagePluginAdmission(observation(SPACE, { enabled: false }))
  assert.equal(disabled.status, 'disabled')
  assert.equal(disabled.newGenerationAllowed, false)
  assert.equal(disabled.existingProjectsPreserved, true)
  assert.equal(disabled.existingDeliveriesPreserved, true)

  const native = evaluateImagePluginAdmission(observation(SPACE, { adapter: null }))
  assert.equal(native.status, 'native-only')
  assert.equal(native.linked, false)
  assert.equal(native.nativeConversationAvailable, true)
  assert.equal(native.reasonCode, 'NO_ADAPTER')

  const noReceipt = evaluateImagePluginAdmission(observation(SPACE, { receipt: null }))
  assert.equal(noReceipt.status, 'native-only')
  assert.equal(noReceipt.reasonCode, 'NO_RECEIPT_CAPABILITY')
})

test('插件准入复核：版本/作用域/工具权限/适配/回执任一不满足都不能联动', () => {
  assert.equal(evaluateImagePluginAdmission(observation(SPACE, { packageVersion: '4.0.0' })).status, 'needs-review')
  assert.equal(evaluateImagePluginAdmission(observation(SPACE, { packageVersion: '3.4.0' })).status, 'linked')
  assert.equal(evaluateImagePluginAdmission(observation(SPACE, { packageVersion: '3.3.9' })).reasonCode, 'UNSUPPORTED_PLUGIN_VERSION')
  assert.equal(evaluateImagePluginAdmission(observation(SPACE, { configScope: 'global' })).reasonCode, 'CONFIG_SCOPE_NOT_SPACE')
  assert.equal(evaluateImagePluginAdmission(observation(SPACE, {
    tools: [{ name: CODEX_IMAGE_TOOL_NAME, available: true, granted: false }],
  })).reasonCode, 'TOOL_NOT_GRANTED')
  assert.equal(evaluateImagePluginAdmission(observation(SPACE, {
    tools: [{ name: 'other_tool', available: true, granted: true }],
  })).reasonCode, 'TOOL_UNAVAILABLE')
  assert.equal(evaluateImagePluginAdmission(observation(SPACE, {
    adapter: { id: 'workbench-image', version: '1.0.0', contractVersion: '1', supportedPages: ['product-images', 'posters', 'poster-remake'] },
  })).reasonCode, 'ADAPTER_INCOMPATIBLE')
  assert.equal(evaluateImagePluginAdmission(observation(SPACE, {
    adapter: { id: 'workbench-image', version: '1.0.0', contractVersion: '2', supportedPages: [...IMAGE_PRO_PAGES] },
  })).reasonCode, 'ADAPTER_INCOMPATIBLE')
  assert.equal(evaluateImagePluginAdmission(observation(SPACE, {
    receipt: { parserVersion: '1', supportsAttachmentId: true, supportsMediaType: true, supportsBytes: true, supportsDimensions: true, supportsOwnership: false },
  })).reasonCode, 'RECEIPT_CAPABILITY_INCOMPLETE')
  assert.equal(evaluateImagePluginAdmission(observation(SPACE, { packageName: 'other-image-plugin' })).reasonCode, 'PACKAGE_MISMATCH')
})

test('插件升级、切空间、停用后重启用都必须带旧准入重验', () => {
  const approvedNorth = evaluateImagePluginAdmission(observation(SPACE))
  const upgraded = evaluateImagePluginAdmission(observation(SPACE, { packageVersion: '3.5.0' }), approvedNorth)
  assert.equal(upgraded.status, 'needs-review')
  assert.equal(upgraded.reasonCode, 'PLUGIN_STATE_CHANGED')
  assert.equal(evaluateImagePluginAdmission(observation(SPACE, { packageVersion: '3.5.0' })).status, 'linked')

  const south = evaluateImagePluginAdmission(observation('south'), approvedNorth)
  assert.equal(south.status, 'needs-review')
  assert.equal(south.reasonCode, 'SPACE_CHANGED')
  assert.equal(evaluateImagePluginAdmission(observation('south')).status, 'linked')

  const disabled = evaluateImagePluginAdmission(observation(SPACE, { enabled: false }), approvedNorth)
  assert.equal(disabled.status, 'disabled')
  const reenabled = evaluateImagePluginAdmission(observation(SPACE), disabled)
  assert.equal(reenabled.status, 'needs-review')
  assert.equal(reenabled.reasonCode, 'RE_ENABLED')

  const scopeChanged = evaluateImagePluginAdmission(observation(SPACE, { configScope: 'profile' }), approvedNorth)
  assert.equal(scopeChanged.status, 'needs-review')
  assert.notEqual(scopeChanged.fingerprint, approvedNorth.fingerprint)
})

test('插件准入仓库按空间隔离，变化后首次复核、再次确认才更新基线', () => {
  const store = createImagePluginAdmissionStore()
  assert.equal(store.verify(observation(SPACE)).status, 'linked')
  assert.equal(store.verify(observation('south')).status, 'linked')
  assert.equal(store.get(SPACE)?.status, 'linked')
  assert.equal(store.get('south')?.status, 'linked')

  const changedNorth = store.verify(observation(SPACE, { packageVersion: '3.5.0' }))
  assert.equal(changedNorth.status, 'needs-review')
  assert.equal(changedNorth.reasonCode, 'PLUGIN_STATE_CHANGED')
  assert.equal(store.get('south')?.fingerprint, store.verify(observation('south')).fingerprint)

  assert.equal(store.verify(observation(SPACE, { packageVersion: '3.5.0' })).status, 'linked')
  assert.equal(store.verify(observation(SPACE, { enabled: false })).status, 'disabled')
  assert.equal(store.get(SPACE)?.status, 'linked', '停用不清除既有准入引用')
  assert.equal(store.verify(observation(SPACE)).status, 'linked', '重新启用后重新核验')
  assert.equal(store.verify(observation(SPACE, { installed: false })).status, 'not-installed')
  assert.equal(store.get(SPACE), null)
})

// ── 2. 四专业页单张入口与计划校验 ───────────────────────────────────────────

test('只有四专业页有单张入口，对应既有 generate/edit-image 动作仍为 blocked', () => {
  assert.deepEqual([...IMAGE_PRO_PAGES], ['product-images', 'posters', 'poster-remake', 'detail-page'])
  assert.deepEqual(Object.keys(IMAGE_PAGE_SPECS).sort(), [...IMAGE_PRO_PAGES].sort())
  for (const page of IMAGE_PRO_PAGES) {
    const spec = IMAGE_PAGE_SPECS[page]
    assert.equal(spec.page, page)
    assert.equal(spec.actionId, `${page}:generate`)
    assert.equal(spec.editActionId, `${page}:edit-image`)
    for (const actionId of [spec.actionId, spec.editActionId]) {
      const action = STUDIO_ACTIONS.find((candidate) => candidate.actionId === actionId)
      assert.ok(action, `${actionId} 应仍登记在既有动作目录`)
      assert.equal(action.kind, 'blocked', `${actionId} 不应被本模块擅自改成可执行动作`)
    }
  }
  assert.equal(errCode(validateImagePlan({ ...productPlan(), page: 'xiaohongshu' })), 'UNKNOWN_PAGE')
})

test('产品图：必须保留产品特征与视角，且必需 product 参考不可被无关图片替代', () => {
  const plan = ok(validateImagePlan(productPlan()))
  assert.equal(plan.targets.length, 1)
  assert.equal(plan.targets[0].targetId, 'primary')
  assert.match(plan.targets[0].prompt, /青绿色杯身、可拆洗杯盖/)
  assert.match(plan.targets[0].prompt, /正面 45 度/)
  assert.equal(errCode(validateImagePlan(productPlan({ references: [] }))), 'MISSING_REQUIRED_REFERENCE')
  assert.equal(errCode(validateImagePlan(productPlan({ references: [productRef('style-only', { role: 'style' })] }))), 'MISSING_REQUIRED_REFERENCE')
  assert.equal(errCode(validateImagePlan(productPlan({ references: [productRef('u', { authorized: false })] }))), 'REFERENCE_NOT_AUTHORIZED')
  assert.equal(errCode(validateImagePlan(productPlan({ references: [productRef('u', { readable: false })] }))), 'REFERENCE_NOT_READABLE')
  assert.equal(errCode(validateImagePlan(productPlan({ references: [productRef('u', { spaceId: 'south' })] }))), 'REFERENCE_WRONG_SPACE')
  assert.equal(errCode(validateImagePlan(productPlan({ productFeatures: '  ' }))), 'INVALID_FIELD')
  assert.equal(errCode(validateImagePlan(productPlan({ viewpoint: '' }))), 'INVALID_FIELD')
})

test('海报：确认主副标题、版式与比例；比例必须匹配输出尺寸', () => {
  const plan = ok(validateImagePlan(posterPlan()))
  assert.equal(plan.targets.length, 1)
  assert.match(plan.targets[0].prompt, /主标题：轻装出发/)
  assert.match(plan.targets[0].prompt, /副标题：青杯陪你通勤/)
  assert.match(plan.targets[0].prompt, /版式：左文右图、底部留白/)
  assert.equal(errCode(validateImagePlan(posterPlan({ mainTitle: '' }))), 'INVALID_FIELD')
  assert.equal(errCode(validateImagePlan(posterPlan({ subtitle: '' }))), 'INVALID_FIELD')
  assert.equal(errCode(validateImagePlan(posterPlan({ layout: '' }))), 'INVALID_FIELD')
  assert.equal(errCode(validateImagePlan(posterPlan({ ratio: '9:16' }))), 'RATIO_SIZE_MISMATCH')
  assert.equal(errCode(validateImagePlan(posterPlan({ ratio: 'wide' }))), 'INVALID_RATIO')
  assert.equal(errCode(validateImagePlan(posterPlan({ size: '1024x0' }))), 'INVALID_SIZE')
})

test('海报复刻：必须有获授权原图，保留项与替换项均非空且互不冲突', () => {
  const plan = ok(validateImagePlan(remakePlan()))
  assert.match(plan.targets[0].prompt, /获授权原图/)
  assert.match(plan.targets[0].prompt, /保留项：品牌标志；原版式/)
  assert.match(plan.targets[0].prompt, /替换项：旧主标题；旧产品图/)
  assert.equal(errCode(validateImagePlan(remakePlan({ references: [] }))), 'MISSING_REQUIRED_REFERENCE')
  assert.equal(errCode(validateImagePlan(remakePlan({ references: [productRef()] }))), 'MISSING_REQUIRED_REFERENCE')
  assert.equal(errCode(validateImagePlan(remakePlan({ references: [posterRef({ authorized: false })] }))), 'REFERENCE_NOT_AUTHORIZED')
  assert.equal(errCode(validateImagePlan(remakePlan({ keepItems: [] }))), 'INVALID_FIELD')
  assert.equal(errCode(validateImagePlan(remakePlan({ replaceItems: [] }))), 'INVALID_FIELD')
  assert.equal(errCode(validateImagePlan(remakePlan({ keepItems: ['品牌标志', '品牌标志'] }))), 'ITEM_DUPLICATE')
  assert.equal(errCode(validateImagePlan(remakePlan({ keepItems: ['品牌标志'], replaceItems: ['品牌标志'] }))), 'ITEM_CONFLICT')
})

test('详情页：1–12 屏独立编号且有序，缺参考或编号错位均拒绝', () => {
  const plan = ok(validateImagePlan(detailPlan(5)))
  assert.equal(plan.targets.length, 5)
  assert.deepEqual(plan.targets.map((target) => target.targetId), [1, 2, 3, 4, 5].map(detailScreenTargetId))
  assert.deepEqual(plan.targets.map((target) => target.index), [1, 2, 3, 4, 5])
  assert.match(plan.targets[1].prompt, /第 2 屏 \/ 共 5 屏/)
  assert.match(plan.targets[1].prompt, /本屏标题：第 2 屏标题/)
  assert.equal(plan.targets.every((target) => target.size === '1024x1536'), true)
  const screens = detailPlan(3).screens
  screens[2].index = 4
  assert.equal(errCode(validateImagePlan(detailPlan(3, { screens }))), 'SCREEN_ORDER_INVALID')
  assert.equal(errCode(validateImagePlan(detailPlan(1, { screens: [] }))), 'INVALID_SCREENS')
  assert.equal(errCode(validateImagePlan(detailPlan(13))), 'INVALID_SCREENS')
  assert.equal(errCode(validateImagePlan(detailPlan(2, { references: [] }))), 'MISSING_REQUIRED_REFERENCE')
  const missingCopy = detailPlan(2).screens
  missingCopy[1].copy = ' '
  assert.equal(errCode(validateImagePlan(detailPlan(2, { screens: missingCopy }))), 'INVALID_FIELD')
})

// ── 3. 回执核验：对应轮次、真实回执、可读附件与归属 ────────────────────────────

test('回执核验正例：本轮调用与结果匹配，回执与回读附件一致才成为 verified（仍未采纳）', () => {
  const session = sessionFor(productPlan())
  const request = startAttempt(session)
  assert.equal(request.toolName, CODEX_IMAGE_TOOL_NAME)
  assert.equal(request.revision, 1)
  assert.equal(request.prompt.includes('青绿色杯身'), true)
  assert.equal(request.size, '1024x1024')
  const attachmentId = digest(77)
  const verified = ok(verifyImageReceiptForTarget({
    request, round: roundFor(request, attachmentId), attachment: attachmentFor(request, attachmentId),
  }))
  assert.equal(verified.simulated, false)
  assert.equal(verified.attachmentId, attachmentId)
  assert.equal(verified.size, '1024x1024')
  assert.equal(verified.page, 'product-images')
  assert.equal(verified.projectId, PROJECT)
  assert.equal(verified.targetId, 'primary')
  assert.equal(verified.revision, 1)
  assert.equal(snapshot(session).targets[0].status, 'submitted', '纯核验函数不改变会话状态')
})

test('错轮/错调用/错结果/模拟/纯文字回执全部拒绝', () => {
  const session = sessionFor(productPlan())
  const request = startAttempt(session)
  const attachmentId = digest(78)
  const baseRound = roundFor(request, attachmentId)
  const attachment = attachmentFor(request, attachmentId)

  assert.equal(errCode(verifyImageReceiptForTarget({ request, round: { ...baseRound, turnId: 'turn:other' }, attachment })), 'WRONG_ROUND')
  assert.equal(errCode(verifyImageReceiptForTarget({
    request, round: { ...baseRound, calls: [{ ...baseRound.calls[0], id: 'call:other' }] }, attachment,
  })), 'TOOL_CALL_MISMATCH')
  assert.equal(errCode(verifyImageReceiptForTarget({
    request, round: { ...baseRound, results: [{ ...baseRound.results[0], toolCallId: 'call:other' }] }, attachment,
  })), 'TOOL_RESULT_MISSING')
  assert.equal(errCode(verifyImageReceiptForTarget({
    request, round: { ...baseRound, results: [{ ...baseRound.results[0], turnId: 'turn:other' }] }, attachment,
  })), 'WRONG_ROUND')

  const simulated = createSimulatedCodexImageReceipt(request.prompt, request.size)
  assert.equal(errCode(verifyImageReceiptForTarget({
    request, round: { ...baseRound, results: [{ ...baseRound.results[0], result: simulated }] }, attachment,
  })), 'SIMULATED_RECEIPT')
  assert.equal(errCode(verifyImageReceiptForTarget({
    request, round: { ...baseRound, results: [{ ...baseRound.results[0], result: '已为你生成图片' }] }, attachment,
  })), 'TEXT_ONLY_RESULT')
  assert.equal(errCode(verifyImageReceiptForTarget({
    request, round: { ...baseRound, results: [{ ...baseRound.results[0], result: { text: '图片已生成' } }] }, attachment,
  })), 'TEXT_ONLY_RESULT')
  assert.equal(errCode(verifyImageReceiptForTarget({
    request, round: { ...baseRound, results: [{ ...baseRound.results[0], result: { size: '1024x1024' } }] }, attachment,
  })), 'MISSING_ATTACHMENT_ID')
})

test('附件缺失/不可读/ID/媒体/字节/尺寸/作品/修订/请求任一不一致都拒绝', () => {
  const session = sessionFor(productPlan())
  const request = startAttempt(session)
  const attachmentId = digest(79)
  const round = roundFor(request, attachmentId)
  const attachment = attachmentFor(request, attachmentId)
  const verify = (patch: Partial<ImageAttachmentReadback> | null) => verifyImageReceiptForTarget({
    request, round, attachment: patch === null ? null : { ...attachment, ...patch },
  })

  assert.equal(errCode(verify(null)), 'ATTACHMENT_MISSING')
  assert.equal(errCode(verify({ readable: false })), 'ATTACHMENT_UNREADABLE')
  assert.equal(errCode(verify({ attachmentId: digest(80) })), 'ATTACHMENT_ID_MISMATCH')
  assert.equal(errCode(verify({ mediaType: 'image/jpeg' })), 'ATTACHMENT_MEDIA_TYPE_MISMATCH')
  assert.equal(errCode(verify({ bytes: 1 })), 'ATTACHMENT_BYTES_MISMATCH')
  assert.equal(errCode(verify({ width: 1024, height: 512 })), 'ATTACHMENT_SIZE_MISMATCH')
  assert.equal(errCode(verifyImageReceiptForTarget({
    request, round: roundFor(request, attachmentId, { size: '512x512' }),
    attachment: { ...attachment, width: 512, height: 512 },
  })), 'RECEIPT_SIZE_MISMATCH')
  assert.equal(errCode(verify({ spaceId: 'south' })), 'ATTACHMENT_WRONG_SPACE')
  assert.equal(errCode(verify({ projectId: 'other-project' })), 'ATTACHMENT_WRONG_PROJECT')
  assert.equal(errCode(verify({ targetId: 'screen:2' })), 'ATTACHMENT_WRONG_TARGET')
  assert.equal(errCode(verify({ revision: 2 })), 'ATTACHMENT_WRONG_REVISION')
  assert.equal(errCode(verify({ requestId: 'imgreq:other' })), 'ATTACHMENT_WRONG_REQUEST')
})

// ── 4. 单张确认、重复点击、取消、改参重确认与失败重试 ──────────────────────────

test('先审文字方案再逐张确认：确认前须预览，一次令牌只提交一次，重复点击不产生第二次调用', () => {
  const session = sessionFor(productPlan())
  assert.equal(errCode(session.previewTarget('primary', 1)), 'TEXT_PLAN_NOT_APPROVED')
  assert.equal(errCode(session.approveTextPlan(2)), 'REVISION_MISMATCH')
  ok(session.approveTextPlan(1))
  assert.equal(errCode(session.confirmTarget('primary', 1)), 'TARGET_NOT_PREVIEWED')
  const preview = ok(session.previewTarget('primary', 1))
  assert.equal(preview.prompt.includes('青绿色杯身'), true)
  assert.equal(preview.references.length, 1)
  assert.equal(preview.size, '1024x1024')
  assert.equal(preview.costNotice, DEFAULT_IMAGE_COST_NOTICE)
  assert.equal(preview.revision, 1)
  assert.equal(preview.composed, false)
  assert.equal(errCode(session.submitTarget('primary', 'forged')), 'CONFIRMATION_REQUIRED')
  const confirmation = ok(session.confirmTarget('primary', 1))
  assert.equal(confirmation.targetId, 'primary')
  assert.equal(confirmation.revision, 1)
  assert.equal(errCode(session.submitTarget('primary', 'forged')), 'INVALID_CONFIRMATION')
  assert.equal(session.requests().length, 0)

  const request = ok(session.submitTarget('primary', confirmation.token))
  assert.equal(request.attempt, 1)
  assert.equal(session.requests().length, 1)
  assert.equal(errCode(session.submitTarget('primary', confirmation.token)), 'ALREADY_SUBMITTED')
  assert.equal(session.requests().length, 1, '重复点击只提交一次')
  assert.equal(snapshot(session).targets[0].status, 'submitted')
})

test('单张先核验再预览再采纳；未预览不能采纳，采纳后完成', () => {
  const session = sessionFor(productPlan())
  const request = startAttempt(session)
  const attachmentId = digest(90)
  const verified = ok(session.verifyTargetResult('primary', roundFor(request, attachmentId), attachmentFor(request, attachmentId)))
  assert.equal(snapshot(session).targets[0].status, 'verified')
  assert.equal(snapshot(session).adoptedCount, 0)
  assert.equal(errCode(session.adoptTarget('primary')), 'RESULT_NOT_PREVIEWED')
  const previewed = ok(session.previewGeneratedImage('primary'))
  assert.equal(previewed.attachmentId, verified.attachmentId)
  assert.equal(snapshot(session).targets[0].resultPreviewed, true)
  const adopted = ok(session.adoptTarget('primary'))
  assert.equal(adopted.attachmentId, attachmentId)
  assert.equal(snapshot(session).stage, 'completed')
  assert.equal(snapshot(session).adoptedCount, 1)
})

test('取消零调用；改参数或换素材递增修订并要求重新确认，旧令牌不能再用', () => {
  const session = sessionFor(productPlan())
  const { confirmation } = approvePreviewConfirm(session)
  ok(session.cancelTarget('primary'))
  assert.equal(session.requests().length, 0, '取消不产生工具调用')
  assert.equal(errCode(session.submitTarget('primary', confirmation.token)), 'CONFIRMATION_REQUIRED')
  assert.equal(session.requests().length, 0)

  const second = sessionFor(productPlan())
  const firstConfirm = approvePreviewConfirm(second).confirmation
  const revised = ok(second.revisePlan(productPlan({ productFeatures: '青绿色杯身、可拆洗杯盖、防滑杯底' })))
  assert.equal(revised.revision, 2)
  assert.equal(revised.stage, 'plan-review')
  assert.equal(revised.planApprovedRevision, null)
  assert.equal(errCode(second.submitTarget('primary', firstConfirm.token)), 'TEXT_PLAN_NOT_APPROVED')
  assert.equal(errCode(second.previewTarget('primary', 1)), 'REVISION_MISMATCH')
  ok(second.approveTextPlan(2))
  ok(second.previewTarget('primary', 2))
  const newConfirm = ok(second.confirmTarget('primary', 2))
  assert.notEqual(newConfirm.token, firstConfirm.token)
  assert.equal(newConfirm.revision, 2)
  assert.equal(errCode(second.submitTarget('primary', firstConfirm.token)), 'INVALID_CONFIRMATION')
  const request = ok(second.submitTarget('primary', newConfirm.token))
  assert.equal(request.revision, 2)
  assert.equal(request.attempt, 1)
  assert.equal(second.requests().length, 1)

  const third = sessionFor(productPlan())
  approvePreviewConfirm(third)
  const changedMaterial = ok(third.revisePlan(productPlan({ references: [productRef('ref-product-v2')] })))
  assert.equal(changedMaterial.revision, 2)
  assert.equal(errCode(third.approveTextPlan(1)), 'REVISION_MISMATCH')
  ok(third.approveTextPlan(2))
  assert.equal(errCode(third.previewTarget('primary', 1)), 'REVISION_MISMATCH')
})

test('失败只允许用户重试当前一张；超时/回执不明须先核对，重试必须重新预览确认', () => {
  const session = sessionFor(productPlan())
  const request = startAttempt(session)
  const wrongRound = { ...roundFor(request, digest(91)), turnId: 'turn:stale' }
  assert.equal(errCode(session.verifyTargetResult('primary', wrongRound, attachmentFor(request, digest(91)))), 'WRONG_ROUND')
  assert.equal(snapshot(session).targets[0].status, 'failed')
  assert.equal(session.requests().length, 1, '失败不自动重发')
  assert.equal(errCode(session.previewTarget('primary', 1)), 'TARGET_NOT_PREVIEWABLE')
  ok(session.retryTarget('primary', 1))
  assert.equal(session.requests().length, 1, '手动重试也要重新确认后才调用')
  const retryConfirm = approvePreviewConfirm(session).confirmation
  const retryRequest = ok(session.submitTarget('primary', retryConfirm.token))
  assert.equal(retryRequest.attempt, 2)
  assert.equal(session.requests().length, 2)
  ok(session.recordTargetFailure('primary', 'timeout'))
  assert.equal(errCode(session.retryTarget('primary', 1)), 'RECONCILE_REQUIRED')
  assert.equal(session.requests().length, 2)
  ok(session.retryTarget('primary', 1, { afterUncertain: true }))
  assert.equal(session.requests().length, 2)
  startAttempt(session)
  assert.equal(session.requests().length, 3)
  ok(session.recordTargetFailure('primary', 'unknown'))
  assert.equal(errCode(session.retryTarget('primary', 1)), 'RECONCILE_REQUIRED')
  ok(session.retryTarget('primary', 1, { afterUncertain: true }))
  assert.equal(errCode(session.adoptTarget('primary')), 'NO_VERIFIED_RESULT')
})

// ── 5. 详情页：逐屏确认、单屏重试、退回重做、逐张采纳、另行确认合成 ────────────

test('详情页逐屏顺序、取消阻断、失败只重试该屏、补齐后按 1→5 预览并另行确认合成', () => {
  const session = sessionFor(detailPlan(5))
  ok(session.approveTextPlan(1))
  assert.equal(errCode(session.previewTarget('screen:2', 1)), 'NOT_CURRENT_TARGET')
  assert.equal(errCode(session.previewTarget('screen:3', 1)), 'NOT_CURRENT_TARGET')

  const firstConfirm = approvePreviewConfirm(session, 'screen:1').confirmation
  ok(session.cancelTarget('screen:1'))
  assert.equal(session.requests().length, 0, '取消第一屏零调用')
  assert.equal(errCode(session.previewTarget('screen:2', 1)), 'NOT_CURRENT_TARGET', '取消后不得启动下一屏')
  assert.equal(errCode(session.submitTarget('screen:1', firstConfirm.token)), 'CONFIRMATION_REQUIRED')
  ok(session.retryTarget('screen:1', 1))

  const completed: Record<string, { attachmentId: string; verificationId: string; revision: number }> = {}
  const first = completeTarget(session, 'screen:1', digest(201))
  completed['screen:1'] = first.adopted
  assert.equal(session.requests().length, 1)

  const secondRequest = startAttempt(session, 'screen:2')
  assert.equal(session.requests().length, 2)
  const badRound = { ...roundFor(secondRequest, digest(202)), turnId: 'turn:wrong' }
  assert.equal(errCode(session.verifyTargetResult('screen:2', badRound, attachmentFor(secondRequest, digest(202)))), 'WRONG_ROUND')
  assert.equal(snapshot(session).targets[1].status, 'failed')
  assert.equal(errCode(session.previewTarget('screen:3', 1)), 'NOT_CURRENT_TARGET', '第二屏失败时第三屏不得启动')
  assert.equal(session.requests().length, 2, '失败不自动续跑或重发')
  ok(session.retryTarget('screen:2', 1))
  const secondRetry = startAttempt(session, 'screen:2')
  assert.equal(secondRetry.attempt, 2)
  assert.equal(session.requests().length, 3)
  const secondAttachment = digest(203)
  ok(session.verifyTargetResult('screen:2', roundFor(secondRetry, secondAttachment), attachmentFor(secondRetry, secondAttachment)))
  ok(session.previewGeneratedImage('screen:2'))
  completed['screen:2'] = ok(session.adoptTarget('screen:2'))

  for (const [index, attachmentId] of [[3, digest(204)], [4, digest(205)], [5, digest(206)]] as const) {
    const targetId = detailScreenTargetId(index)
    const done = completeTarget(session, targetId, attachmentId)
    completed[targetId] = done.adopted
  }
  assert.equal(snapshot(session).stage, 'compose-review')
  assert.equal(snapshot(session).adoptedCount, 5)
  assert.equal(session.requests().length, 6, '仅第二屏多一次重试请求')

  const beforeRedo = snapshot(session)
  const otherIds = ['screen:1', 'screen:3', 'screen:4', 'screen:5'].map((id) => completed[id].attachmentId)
  assert.deepEqual(otherIds, [digest(201), digest(204), digest(205), digest(206)])

  const redone = ok(session.redoAdoptedScreen('screen:2', 1))
  assert.equal(redone.stage, 'in-progress')
  assert.equal(redone.currentTargetId, 'screen:2')
  assert.equal(redone.adoptedCount, 4, '其余四屏保持已采纳')
  assert.equal(errCode(session.previewTarget('screen:3', 1)), 'NOT_CURRENT_TARGET', '退回后只能操作第二屏')

  const redo = completeTarget(session, 'screen:2', digest(207))
  assert.equal(snapshot(session).stage, 'compose-review')
  assert.equal(snapshot(session).adoptedCount, 5)
  assert.equal(session.requests().length, 7, '重做第二屏只新增一次该屏请求')
  for (const id of ['screen:1', 'screen:3', 'screen:4', 'screen:5']) {
    assert.equal(session.adoptions().some((adopted) => adopted.targetId === id && adopted.attachmentId === completed[id].attachmentId), true)
    assert.equal(session.adoptions().some((adopted) => adopted.targetId === id && adopted.revision === beforeRedo.revision), true)
  }
  assert.equal(redo.adopted.attachmentId, digest(207))

  const preview = ok(session.previewComposition())
  assert.equal(preview.composed, false)
  assert.equal(preview.originalsPreserved, true)
  assert.deepEqual(preview.screens.map((screen) => screen.targetId), [1, 2, 3, 4, 5].map(detailScreenTargetId))
  assert.deepEqual(preview.screens.map((screen) => screen.attachmentId), [digest(201), digest(207), digest(204), digest(205), digest(206)])
  assert.equal(errCode(session.previewComposition(['screen:2', 'screen:1', 'screen:3', 'screen:4', 'screen:5'])), 'COMPOSITION_ORDER_MISMATCH')

  assert.equal(errCode(session.composeDetailPage('forged')), 'COMPOSITION_NOT_CONFIRMED')
  const compositionConfirm = ok(session.confirmComposition(1))
  assert.equal(errCode(session.composeDetailPage('forged')), 'INVALID_COMPOSITION_CONFIRMATION')
  assert.equal(errCode(session.composeDetailPage(compositionConfirm.token, { fail: true })), 'COMPOSITION_FAILED')
  assert.equal(session.compositionVersions().length, 0, '合成失败不产生新版本')
  assert.equal(snapshot(session).adoptedCount, 5, '合成失败保留全部单张')
  assert.equal(snapshot(session).stage, 'compose-review')

  const secondCompositionConfirm = ok(session.confirmComposition(1))
  const version = ok(session.composeDetailPage(secondCompositionConfirm.token))
  assert.equal(version.version, 1)
  assert.equal(version.page, 'detail-page')
  assert.equal(version.screenCount, 5)
  assert.equal(version.originalsPreserved, true)
  assert.deepEqual(version.targetIds, [1, 2, 3, 4, 5].map(detailScreenTargetId))
  assert.deepEqual(version.attachmentIds, [digest(201), digest(207), digest(204), digest(205), digest(206)])
  assert.equal(session.compositionVersions().length, 1)
  assert.equal(snapshot(session).stage, 'completed')
  assert.equal(session.adoptions().filter((adopted) => adopted.targetId === 'screen:2').length, 2, '旧第二屏采纳记录也保留')
  assert.equal(errCode(session.composeDetailPage(secondCompositionConfirm.token)), 'SCREENS_NOT_ADOPTED', '合成确认令牌一次使用')
})

test('详情页缺屏或尺寸冲突不合成、保留单张与旧版本；非详情页拒绝合成', () => {
  const session = sessionFor(detailPlan(2))
  ok(session.approveTextPlan(1))
  assert.equal(errCode(session.confirmComposition(1)), 'SCREENS_NOT_ADOPTED')
  completeTarget(session, 'screen:1', digest(301))
  assert.equal(errCode(session.previewComposition()), 'SCREENS_NOT_ADOPTED')
  assert.equal(snapshot(session).adoptedCount, 1)

  const conflictPlan = detailPlan(2)
  conflictPlan.screens[1].size = '1024x1024'
  const conflict = sessionFor(conflictPlan)
  ok(conflict.approveTextPlan(1))
  completeTarget(conflict, 'screen:1', digest(302))
  const secondRequest = startAttempt(conflict, 'screen:2')
  assert.equal(secondRequest.size, '1024x1024')
  const second = digest(303)
  ok(conflict.verifyTargetResult('screen:2', roundFor(secondRequest, second), attachmentFor(secondRequest, second)))
  ok(conflict.previewGeneratedImage('screen:2'))
  ok(conflict.adoptTarget('screen:2'))
  assert.equal(snapshot(conflict).stage, 'compose-review')
  assert.equal(errCode(conflict.confirmComposition(1)), 'SIZE_CONFLICT')
  assert.equal(errCode(conflict.previewComposition()), 'SIZE_CONFLICT')
  assert.equal(conflict.compositionVersions().length, 0)
  assert.equal(snapshot(conflict).adoptedCount, 2, '尺寸冲突仍保留两张单图')

  const single = sessionFor(productPlan())
  ok(single.approveTextPlan(1))
  assert.equal(errCode(single.confirmComposition(1)), 'NOT_DETAIL_PAGE')
  assert.equal(errCode(single.previewComposition()), 'NOT_DETAIL_PAGE')
  assert.equal(errCode(single.redoAdoptedScreen('primary', 1)), 'NOT_DETAIL_PAGE')
})

test('已有合成版本时新合成只追加版本，不覆盖旧版；改计划不丢旧采纳与旧版本记录', () => {
  const session = sessionFor(detailPlan(1), { existingCompositionVersion: 2 })
  ok(session.approveTextPlan(1))
  completeTarget(session, 'screen:1', digest(401))
  const firstConfirm = ok(session.confirmComposition(1))
  const version3 = ok(session.composeDetailPage(firstConfirm.token))
  assert.equal(version3.version, 3)

  const changed = sessionFor(detailPlan(2), { existingCompositionVersion: 1 })
  ok(changed.approveTextPlan(1))
  completeTarget(changed, 'screen:1', digest(402))
  const revised = ok(changed.revisePlan(detailPlan(2, { aiPlan: '新版两屏详情，统一浅青色调' })))
  assert.equal(revised.revision, 2)
  assert.equal(revised.stage, 'plan-review')
  assert.equal(revised.adoptedCount, 0)
  assert.equal(changed.adoptions().length, 1, '旧修订的采纳记录保留')
  assert.equal(revised.plan.fingerprint === changed.snapshot().plan.fingerprint, true)
  ok(changed.approveTextPlan(2))
  completeTarget(changed, 'screen:1', digest(403))
  completeTarget(changed, 'screen:2', digest(404))
  const newConfirm = ok(changed.confirmComposition(2))
  const version2 = ok(changed.composeDetailPage(newConfirm.token))
  assert.equal(version2.version, 2)
  assert.deepEqual(version2.attachmentIds, [digest(403), digest(404)])
})
