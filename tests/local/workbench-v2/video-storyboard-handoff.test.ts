import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdir, mkdtemp, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  HANDOFF_EFFECTS,
  MANUAL_VIDEO_ENTRY,
  STORYBOARD_CONFIRMATION_SCOPE,
  VIDEO_EXPORT_SCOPE,
  VIDEO_PLUGIN_CAPABILITIES,
  VideoHandoffRegistry,
  buildManualHandoff,
  buildStoryboardCopyText,
  confirmationStatus,
  confirmStoryboard,
  createStoryboard,
  inspectVideoFile,
  sniffVideoFormat,
  storyboardVersionOf,
  validateStoryboard,
  verifyVideoPlugin,
  videoPluginFingerprint,
  type AuthorizedMaterial,
  type BindProjectInput,
  type ExportStatusReceipt,
  type ExportTask,
  type Storyboard,
  type StoryboardConfirmation,
  type StoryboardShot,
  type VideoAdapterContract,
  type VideoFileProbe,
  type VideoPluginInstallation,
} from '../../../shared/video-storyboard-handoff.ts'
const T0 = Date.parse('2026-12-25T10:00:00.000Z')
const SPACE = 'space-qingbei'
const T = '2026-12-25T10:00:00.000Z'
const CONTRACT: VideoAdapterContract = {
  pluginId: 'synthetic-video-editor',
  adapterVersion: '1.0.0',
  minPluginVersion: '2.0.0',
  maxPluginVersion: '2.9.9',
  requiredTools: ['project.open', 'draft.read', 'export.request', 'export.status'],
  requiredPermissions: ['project.read', 'export.write', 'file.read'],
  requiredCapabilities: [...VIDEO_PLUGIN_CAPABILITIES],
  configScope: 'space',
}
const MP4_BYTES = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypisom'), Buffer.alloc(32, 1)])
const WEBM_BYTES = Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.alloc(32, 2)])
const fsProbe: VideoFileProbe = {
  realpath: (path) => realpath(path),
  stat: async (path) => {
    const info = await stat(path)
    return { isFile: info.isFile(), size: info.size }
  },
  readFile: async (path) => new Uint8Array(await readFile(path)),
}
function installation(overrides: Partial<VideoPluginInstallation> = {}): VideoPluginInstallation {
  return {
    pluginId: CONTRACT.pluginId,
    version: '2.1.0',
    installed: true,
    enabled: true,
    spaceId: SPACE,
    configScope: 'space',
    adapterVersion: CONTRACT.adapterVersion,
    tools: [...CONTRACT.requiredTools],
    permissions: [...CONTRACT.requiredPermissions],
    capabilities: [...CONTRACT.requiredCapabilities],
    ...overrides,
  }
}
function makeShots(): StoryboardShot[] {
  return [1, 2, 3].map((index) => ({
    id: `shot-${index}`,
    number: index,
    durationSec: 5,
    visual: `第 ${index} 镜画面：青杯特写`,
    spoken: `第 ${index} 镜口播：青杯 15 秒讲清一个卖点。`,
    subtitle: `第 ${index} 镜字幕`,
    materialIds: ['mat-cup'],
    missing: [] as string[],
    image: { assetId: `img-${index}`, shotId: `shot-${index}`, mediaType: 'image/png', byteSize: 2048 + index, adopted: true },
    spokenConfirmed: true,
  }))
}
const MATERIALS: AuthorizedMaterial[] = [
  { id: 'mat-cup', label: '青杯授权产品图', kind: 'image', authorized: true, authorizationId: 'auth-mat-1' },
]
function makeStoryboard(overrides: { title?: string; targetDurationSec?: number; shots?: StoryboardShot[]; materials?: AuthorizedMaterial[] } = {}): Storyboard {
  return createStoryboard({
    title: overrides.title ?? '青杯 15 秒三镜分镜',
    targetDurationSec: overrides.targetDurationSec ?? 15,
    shots: overrides.shots ?? makeShots(),
    materials: overrides.materials ?? MATERIALS,
  })
}
function confirm(storyboard: Storyboard, confirmedBy = 'user-owner'): StoryboardConfirmation {
  const result = confirmStoryboard(storyboard, { confirmedBy, confirmedAt: T })
  assert.equal(result.ok, true)
  if (!result.ok) throw new Error('expected ok')
  return result.confirmation
}
function codes(issues: readonly { readonly code: string }[]): string[] {
  return issues.map((issue) => issue.code)
}
function normalizePathForTest(path: string): string {
  return path.replace(/\\/g, '/').replace(/^[A-Za-z]:/, (drive) => drive.toLowerCase())
}
function makeClock(): () => string {
  let tick = 0
  return () => new Date(T0 + (++tick) * 1000).toISOString()
}
function readyRegistry(probe: VideoFileProbe | undefined = fsProbe): VideoHandoffRegistry {
  const registry = new VideoHandoffRegistry({ contract: CONTRACT, spaceId: SPACE, fileProbe: probe, now: makeClock() })
  assert.equal(registry.verify(installation()).state, 'linkable')
  return registry
}
function bindArgs(storyboard: Storyboard, confirmation: StoryboardConfirmation | null | undefined, overrides: Partial<BindProjectInput> = {}): BindProjectInput {
  return {
    businessProjectId: 'proj-qingbei',
    pluginProjectId: 'plugin-proj-qingbei',
    subWorkId: 'work-A',
    sessionRef: 'session-ref-001',
    projectIdentity: 'identity-qingbei-001',
    location: '/synthetic/projects/qingbei',
    title: '青杯 A 稿',
    authorizedRoots: ['/synthetic/roots'],
    targetFormat: 'mp4',
    storyboard,
    confirmation,
    ...overrides,
  }
}
async function bindReady(
  registry: VideoHandoffRegistry,
  storyboard: Storyboard,
  confirmation: StoryboardConfirmation,
  overrides: Partial<BindProjectInput> = {},
) {
  const bound = registry.bindProject(bindArgs(storyboard, confirmation, overrides))
  assert.equal(bound.ok, true)
  if (!bound.ok) throw new Error('expected ok')
  const binding = bound.binding
  const readback = await registry.applyReceipt({
    kind: 'draft-readback',
    receiptId: `readback-${binding.id}-${binding.storyboardVersion}`,
    pluginId: CONTRACT.pluginId,
    spaceId: SPACE,
    pluginProjectId: binding.pluginProjectId,
    subWorkId: binding.subWorkId,
    storyboardVersion: binding.storyboardVersion,
    readbackDigest: binding.storyboardVersion,
    receivedAt: '2026-12-25T10:01:00.000Z',
  })
  assert.equal(readback.ok, true)
  return binding
}
function authorize(
  registry: VideoHandoffRegistry,
  binding: { readonly id: string },
  storyboard: Storyboard,
  confirmation: StoryboardConfirmation,
  approvedAt = '2026-12-25T10:02:00.000Z',
) {
  const approved = registry.approveExport(binding.id, storyboard, confirmation, { approvedBy: 'user-owner', approvedAt })
  assert.equal(approved.ok, true)
  if (!approved.ok) throw new Error('expected ok')
  return approved.authorization
}
function receiptFor(task: ExportTask, overrides: Partial<ExportStatusReceipt> = {}): ExportStatusReceipt {
  return {
    kind: 'export-status',
    receiptId: `rcpt-${task.id}-${overrides.status ?? 'queued'}-${overrides.receiptId ?? ''}`,
    pluginId: task.pluginId,
    spaceId: task.spaceId,
    pluginProjectId: task.pluginProjectId,
    subWorkId: task.subWorkId,
    taskId: task.id,
    storyboardVersion: task.storyboardVersion,
    status: 'queued',
    simulated: false,
    receivedAt: '2026-12-25T10:03:00.000Z',
    ...overrides,
  }
}
/* ------------------------------------------------------------------ */
/* 1. 分镜校验                                                        */
/* ------------------------------------------------------------------ */
test('分镜校验：镜号、时长、画面、口播、字幕、授权素材、缺项与总时长', () => {
  const clean = makeStoryboard()
  assert.deepEqual(validateStoryboard(clean), [])
  assert.equal(clean.totalDurationSec, 15)
  assert.equal(clean.version, storyboardVersionOf(clean))
  assert.equal(clean.version.startsWith('sb-'), true)
  const shots = makeShots()
  const broken: StoryboardShot[] = [
    {
      ...shots[0], durationSec: 0, visual: ' ', spoken: '', subtitle: ' ',
      materialIds: ['mat-cup', 'mat-missing', 'mat-revoked'], missing: ['杯盖特写'],
      image: null, spokenConfirmed: false,
    },
    {
      ...shots[1], id: 'shot-1', number: 1, durationSec: -2,
      image: { assetId: 'img-2', shotId: 'shot-other', mediaType: 'text/plain', byteSize: 0, adopted: false, simulated: true },
    },
    {
      ...shots[2], id: '', number: 0, durationSec: Number.NaN,
      image: { assetId: ' ', shotId: 'shot-3', mediaType: 'image/png', byteSize: -1, adopted: true },
    },
  ]
  const materials: AuthorizedMaterial[] = [
    { id: 'mat-cup', label: '青杯', kind: 'image', authorized: true },
    { id: 'mat-revoked', label: '未授权原图', kind: 'image', authorized: false },
    { id: 'mat-cup', label: '重复素材', kind: 'image', authorized: true },
  ]
  const issues = validateStoryboard(createStoryboard({ title: '坏分镜', targetDurationSec: 15, shots: broken, materials }))
  const issueCodes = new Set(codes(issues))
  const expected = [
    'duplicate-shot-id', 'invalid-shot-number', 'duplicate-shot-number', 'invalid-duration',
    'empty-visual', 'empty-spoken', 'empty-subtitle', 'missing-items', 'material-missing',
    'material-unauthorized', 'duplicate-material-id', 'missing-image', 'image-not-adopted',
    'image-simulated', 'image-shot-mismatch', 'image-invalid', 'spoken-unconfirmed', 'total-duration-mismatch',
  ]
  for (const code of expected) assert.equal(issueCodes.has(code), true, `应报告 ${code}`)
  assert.equal(issues.some((issue) => issue.code === 'missing-items' && issue.shotId === 'shot-1'), true)
  assert.equal(issues.some((issue) => issue.code === 'image-shot-mismatch' && issue.shotId === 'shot-1'), true)
  const empty = createStoryboard({ title: '', targetDurationSec: 0, shots: [], materials: [] })
  assert.deepEqual(codes(validateStoryboard(empty)).sort(), ['empty-storyboard', 'invalid-target-duration'])
  assert.deepEqual(codes(validateStoryboard(createStoryboard({ ...clean, targetDurationSec: 16 }))), ['total-duration-mismatch'])
})
/* ------------------------------------------------------------------ */
/* 2. 逐镜配对与重新确认                                              */
/* ------------------------------------------------------------------ */
test('逐镜配对与确认：缺图/台词未确认只留草稿，改任一镜需重新确认，文字脚本不等于导出批准', () => {
  const missingImageShots = makeShots()
  missingImageShots[1] = { ...missingImageShots[1], image: null }
  const missingImage = createStoryboard({ title: '缺图', targetDurationSec: 15, shots: missingImageShots, materials: MATERIALS })
  const imageConfirm = confirmStoryboard(missingImage, { confirmedBy: 'user-owner', confirmedAt: T })
  assert.equal(imageConfirm.ok, false)
  if (!imageConfirm.ok) assert.equal(codes(imageConfirm.issues).includes('missing-image'), true)
  const imageHandoff = buildManualHandoff(missingImage, null)
  assert.equal(imageHandoff.ready, false)
  if (!imageHandoff.ready) assert.equal(imageHandoff.state, 'draft-only')
  const unconfirmedShots = makeShots()
  unconfirmedShots[2] = { ...unconfirmedShots[2], spokenConfirmed: false }
  const unconfirmedLine = createStoryboard({ title: '台词未确认', targetDurationSec: 15, shots: unconfirmedShots, materials: MATERIALS })
  const lineConfirm = confirmStoryboard(unconfirmedLine, { confirmedBy: 'user-owner', confirmedAt: T })
  assert.equal(lineConfirm.ok, false)
  if (!lineConfirm.ok) assert.equal(codes(lineConfirm.issues).includes('spoken-unconfirmed'), true)
  assert.equal(buildManualHandoff(unconfirmedLine, null).ready, false)
  const storyboard = makeStoryboard()
  const confirmation = confirm(storyboard)
  assert.equal(confirmation.scope, STORYBOARD_CONFIRMATION_SCOPE)
  assert.equal(confirmation.storyboardVersion, storyboard.version)
  assert.equal(confirmationStatus(storyboard, confirmation).current, true)
  assert.equal(confirmationStatus(storyboard, null).reason, 'missing')
  // 只改第 2 镜字幕 → 版本变化，确认过期，指出 shot-2
  const changed = createStoryboard({
    ...storyboard,
    shots: storyboard.shots.map((shot) => (shot.id === 'shot-2' ? { ...shot, subtitle: '第 2 镜改过的字幕' } : shot)),
  })
  assert.notEqual(changed.version, storyboard.version)
  const stale = confirmationStatus(changed, confirmation)
  assert.equal(stale.current, false)
  assert.equal(stale.reason, 'shot-changed')
  assert.deepEqual(stale.changedShotIds, ['shot-2'])
  const handoff = buildManualHandoff(changed, confirmation)
  assert.equal(handoff.ready, false)
  if (!handoff.ready) {
    assert.equal(handoff.state, 'draft-only')
    assert.equal(handoff.issues.some((issue) => issue.code === 'confirmation-stale'), true)
    assert.equal('copyText' in handoff, false)
  }
  const reconfirmed = confirm(changed)
  assert.equal(confirmationStatus(changed, reconfirmed).current, true)
  assert.equal(buildManualHandoff(changed, reconfirmed).ready, true)
  // 任一镜配图被换也需重新确认
  const imageChanged = createStoryboard({
    ...storyboard,
    shots: storyboard.shots.map((shot) => (shot.id === 'shot-3' ? { ...shot, image: { ...shot.image!, assetId: 'img-3-new' } } : shot)),
  })
  assert.deepEqual(confirmationStatus(imageChanged, confirmation).changedShotIds, ['shot-3'])
  // 素材撤权使版本过期且校验阻断
  const revoked = createStoryboard({ ...storyboard, materials: storyboard.materials.map((m) => ({ ...m, authorized: false })) })
  const revokedStatus = confirmationStatus(revoked, confirmation)
  assert.equal(revokedStatus.current, false)
  assert.equal(revokedStatus.reason, 'version-mismatch')
  assert.equal(validateStoryboard(revoked).some((issue) => issue.code === 'material-unauthorized'), true)
  // 仅有文字分镜确认并不产生导出授权：未核验插件时 approveExport 拒绝
  const registry = new VideoHandoffRegistry({ contract: CONTRACT, spaceId: SPACE, now: makeClock() })
  const approval = registry.approveExport('bind-none', storyboard, confirmation, { approvedBy: 'user-owner', approvedAt: T })
  assert.equal(approval.ok, false)
  if (!approval.ok) assert.equal(approval.code, 'adapter-not-ready')
})
/* ------------------------------------------------------------------ */
/* 3. 默认手动交接                                                    */
/* ------------------------------------------------------------------ */
test('默认手动交接：已确认三镜清单只复制/带入，标未核验，不自动新建/渲染/外发', () => {
  const storyboard = makeStoryboard()
  const handoff = buildManualHandoff(storyboard, confirm(storyboard))
  assert.equal(handoff.ready, true)
  if (!handoff.ready) throw new Error('expected ok')
  assert.equal(handoff.mode, 'manual')
  assert.equal(handoff.verification, '未核验')
  assert.equal(handoff.shotCount, 3)
  assert.equal(handoff.totalDurationSec, 15)
  assert.deepEqual(handoff.steps.map((step) => step.id), ['copy', 'open-studio', 'select', 'verify', 'send'])
  assert.equal(handoff.steps.every((step) => step.done === false), true)
  assert.equal(handoff.entry, MANUAL_VIDEO_ENTRY)
  assert.equal(handoff.effects, HANDOFF_EFFECTS)
  assert.deepEqual(handoff.effects, { autoCreate: false, autoRender: false, autoSend: false, autoExport: false })
  assert.equal('binding' in handoff, false)
  assert.equal('pluginProjectId' in handoff, false)
  assert.match(handoff.copyText, /已确认视频分镜交接单/)
  assert.match(handoff.copyText, new RegExp(handoff.storyboardVersion))
  assert.match(handoff.copyText, /镜头 1｜5 秒/)
  assert.match(handoff.copyText, /口播：第 2 镜口播/)
  assert.match(handoff.copyText, /授权素材：青杯授权产品图（已授权，image）/)
  assert.match(handoff.copyText, /不自动剪辑、渲染或导出/)
  assert.equal(handoff.copyText, buildStoryboardCopyText(storyboard))
  const draft = buildManualHandoff(storyboard, null)
  assert.equal(draft.ready, false)
  if (!draft.ready) assert.equal(draft.issues.some((issue) => issue.code === 'confirmation-required'), true)
})
/* ------------------------------------------------------------------ */
/* 4. 插件准入核验                                                    */
/* ------------------------------------------------------------------ */
test('插件准入核验：未安装/停用/仅原生可用/需复核/可联动，升级与恢复重验', () => {
  const at = T
  assert.equal(verifyVideoPlugin(null, CONTRACT, SPACE, at).state, 'not-installed')
  assert.equal(verifyVideoPlugin(installation({ installed: false }), CONTRACT, SPACE, at).state, 'not-installed')
  assert.equal(verifyVideoPlugin(installation({ pluginId: 'other-plugin' }), CONTRACT, SPACE, at).state, 'not-installed')
  const disabled = verifyVideoPlugin(installation({ enabled: false }), CONTRACT, SPACE, at)
  assert.equal(disabled.state, 'disabled')
  assert.equal(disabled.autoCallAllowed, false)
  const nativeOnly = verifyVideoPlugin(installation({ tools: ['project.open'] }), CONTRACT, SPACE, at)
  assert.equal(nativeOnly.state, 'native-only')
  assert.equal(nativeOnly.reasons.some((reason) => reason.includes('缺少工具')), true)
  assert.equal(verifyVideoPlugin(installation({ capabilities: ['project.read'] }), CONTRACT, SPACE, at).state, 'native-only')
  const reviewVariants = [
    installation({ spaceId: 'space-other' }),
    installation({ configScope: 'user' }),
    installation({ adapterVersion: '9.9.9' }),
    installation({ version: '1.9.9' }),
    installation({ version: '3.0.0' }),
    installation({ permissions: ['project.read'] }),
  ]
  for (const variant of reviewVariants) assert.equal(verifyVideoPlugin(variant, CONTRACT, SPACE, at).state, 'needs-review')
  const good = installation()
  const linkable = verifyVideoPlugin(good, CONTRACT, SPACE, at)
  assert.equal(linkable.state, 'linkable')
  assert.equal(linkable.autoCallAllowed, true)
  assert.deepEqual(linkable.reasons, [])
  // 仅停用/恢复不改变安装指纹；升级会改变
  assert.equal(videoPluginFingerprint(good), videoPluginFingerprint(installation({ enabled: false })))
  assert.notEqual(videoPluginFingerprint(good), videoPluginFingerprint(installation({ version: '2.2.0' })))
  const registry = new VideoHandoffRegistry({ contract: CONTRACT, spaceId: SPACE, now: makeClock() })
  const storyboard = makeStoryboard()
  const confirmation = confirm(storyboard)
  registry.verify(installation({ enabled: false }))
  const refused = registry.bindProject(bindArgs(storyboard, confirmation))
  assert.equal(refused.ok, false)
  if (!refused.ok) assert.equal(refused.code, 'adapter-not-ready')
  assert.equal(registry.listBindings().length, 0)
  // 恢复后必须重新核验才能绑定
  assert.equal(registry.verify(installation()).state, 'linkable')
  assert.equal(registry.bindProject(bindArgs(storyboard, confirmation)).ok, true)
})
/* ------------------------------------------------------------------ */
/* 5. 工程绑定：稳定身份、一工程两作品                                */
/* ------------------------------------------------------------------ */
test('工程绑定：一工程两作品，按稳定 ID 查重不按标题，重复绑定被拒绝', () => {
  const registry = readyRegistry()
  const storyboard = makeStoryboard()
  const confirmation = confirm(storyboard)
  const boundA = registry.bindProject(bindArgs(storyboard, confirmation, { subWorkId: 'work-A', title: '同名稿' }))
  const boundB = registry.bindProject(bindArgs(storyboard, confirmation, { subWorkId: 'work-B', title: '同名稿' }))
  assert.equal(boundA.ok, true)
  assert.equal(boundB.ok, true)
  if (!boundA.ok || !boundB.ok) throw new Error('bind failed')
  assert.notEqual(boundA.binding.id, boundB.binding.id)
  assert.equal(boundA.binding.pluginProjectId, boundB.binding.pluginProjectId)
  assert.equal(boundA.binding.subWorkId, 'work-A')
  assert.equal(boundB.binding.subWorkId, 'work-B')
  const record = boundA.binding
  assert.equal(record.spaceId, SPACE)
  assert.equal(record.businessProjectId, 'proj-qingbei')
  assert.equal(record.pluginId, CONTRACT.pluginId)
  assert.equal(record.pluginVersion, '2.1.0')
  assert.equal(record.sessionRef, 'session-ref-001')
  assert.equal(record.storyboardVersion, storyboard.version)
  // 重复绑定：相同稳定 ID + 相同版本 + 相同插件指纹，即使标题不同也拒绝
  const duplicate = registry.bindProject(bindArgs(storyboard, confirmation, { subWorkId: 'work-A', title: '换一个标题' }))
  assert.equal(duplicate.ok, false)
  if (!duplicate.ok) {
    assert.equal(duplicate.code, 'duplicate-binding')
    assert.equal(duplicate.bindingId, boundA.binding.id)
  }
  assert.equal(registry.listBindings().length, 2)
  // 同名但不同稳定 ID 是另一作品，不按标题合并
  const otherProject = registry.bindProject(bindArgs(storyboard, confirmation, { pluginProjectId: 'plugin-proj-other', subWorkId: 'work-A', title: '同名稿' }))
  assert.equal(otherProject.ok, true)
  assert.equal(registry.listBindings().length, 3)
  // 同一插件子作品不能绑到另一个业务项目
  const conflict = registry.bindProject(bindArgs(storyboard, confirmation, { subWorkId: 'work-A', businessProjectId: 'proj-other', title: '同名稿' }))
  assert.equal(conflict.ok, false)
  if (!conflict.ok) assert.equal(conflict.code, 'binding-conflict')
  // 未确认/已过期分镜不可绑定
  const fresh = makeStoryboard({
    title: '未确认',
    shots: makeShots().map((shot) => (shot.id === 'shot-1' ? { ...shot, visual: '第 1 镜新画面' } : shot)),
  })
  const noConfirm = registry.bindProject(bindArgs(fresh, null))
  assert.equal(noConfirm.ok, false)
  if (!noConfirm.ok) assert.equal(noConfirm.code, 'confirmation-required')
  const stale = registry.bindProject(bindArgs(fresh, confirmation))
  assert.equal(stale.ok, false)
  if (!stale.ok) assert.equal(stale.code, 'confirmation-stale')
})
/* ------------------------------------------------------------------ */
/* 6. 草稿回读、导出请求、排队/执行/未知                              */
/* ------------------------------------------------------------------ */
test('有适配导出：错作品/错版本回执拒绝，草稿回读先核对，状态未知复用原任务不重导', async () => {
  const registry = readyRegistry()
  const storyboard = makeStoryboard()
  const confirmation = confirm(storyboard)
  const bound = registry.bindProject(bindArgs(storyboard, confirmation, { subWorkId: 'work-A' }))
  assert.equal(bound.ok, true)
  if (!bound.ok) throw new Error('expected ok')
  const binding = bound.binding
  // 尚未回读草稿：不能授权导出
  const early = registry.approveExport(binding.id, storyboard, confirmation, { approvedBy: 'user-owner', approvedAt: '2026-12-25T10:02:00.000Z' })
  assert.equal(early.ok, false)
  if (!early.ok) assert.equal(early.code, 'draft-readback-required')
  const baseReadback = {
    kind: 'draft-readback' as const,
    receiptId: 'readback-bad',
    pluginId: CONTRACT.pluginId,
    spaceId: SPACE,
    pluginProjectId: binding.pluginProjectId,
    subWorkId: binding.subWorkId,
    storyboardVersion: binding.storyboardVersion,
    readbackDigest: binding.storyboardVersion,
    receivedAt: '2026-12-25T10:01:00.000Z',
  }
  const badDigest = await registry.applyReceipt({ ...baseReadback, receiptId: 'readback-bad-digest', readbackDigest: 'sb-wrong' })
  assert.equal(badDigest.ok, false)
  if (!badDigest.ok) assert.equal(badDigest.code, 'draft-readback-mismatch')
  const badVersion = await registry.applyReceipt({ ...baseReadback, receiptId: 'readback-bad-version', storyboardVersion: 'sb-wrong' })
  assert.equal(badVersion.ok, false)
  if (!badVersion.ok) assert.equal(badVersion.code, 'wrong-version-receipt')
  const wrongWorkReadback = await registry.applyReceipt({ ...baseReadback, receiptId: 'readback-wrong-work', subWorkId: 'work-B' })
  assert.equal(wrongWorkReadback.ok, false)
  if (!wrongWorkReadback.ok) assert.equal(wrongWorkReadback.code, 'binding-not-found')
  assert.equal(registry.getBinding(binding.id)?.draftReadback, null)
  // 模拟草稿回读只记模拟证据，不算核验通过
  const simulatedReadback = await registry.applyReceipt({ ...baseReadback, receiptId: 'readback-simulated', simulated: true })
  assert.equal(simulatedReadback.ok, true)
  if (simulatedReadback.ok) {
    assert.equal(simulatedReadback.simulated, true)
    assert.equal(simulatedReadback.deliverable, null)
  }
  assert.equal(registry.getBinding(binding.id)?.draftReadback, null)
  assert.equal(registry.getSimulatedEvidence().length, 1)
  const readback = await registry.applyReceipt({ ...baseReadback, receiptId: 'readback-good' })
  assert.equal(readback.ok, true)
  assert.equal(registry.getBinding(binding.id)?.draftReadback?.verified, true)
  const duplicateReadback = await registry.applyReceipt({ ...baseReadback, receiptId: 'readback-good' })
  assert.equal(duplicateReadback.ok, true)
  if (duplicateReadback.ok) assert.equal(duplicateReadback.ignored, true)
  // 无明确导出授权
  const noAuth = registry.requestExport({ id: '', scope: VIDEO_EXPORT_SCOPE, bindingId: binding.id, storyboardVersion: binding.storyboardVersion, approvedBy: 'user-owner', approvedAt: T })
  assert.equal(noAuth.ok, false)
  if (!noAuth.ok) assert.equal(noAuth.code, 'export-not-approved')
  const authorization = authorize(registry, binding, storyboard, confirmation)
  assert.equal(authorization.scope, VIDEO_EXPORT_SCOPE)
  assert.equal(authorization.bindingId, binding.id)
  assert.equal(authorization.storyboardVersion, storyboard.version)
  const created = registry.requestExport(authorization, { taskId: 'synthetic-task-A' })
  assert.equal(created.ok, true)
  if (!created.ok) throw new Error('expected ok')
  assert.equal(created.created, true)
  assert.equal(created.taskId, 'synthetic-task-A')
  assert.equal(created.task.status, 'requested')
  assert.equal(created.task.stages['export-request'].recorded, true)
  assert.equal(created.task.stages['draft-readback'].recorded, true)
  assert.equal(created.task.stages.queued.recorded, false)
  assert.equal(created.task.deliverable, null)
  assert.equal(created.task.spaceId, SPACE)
  assert.equal(created.task.sessionRef, 'session-ref-001')
  assert.equal(created.task.pluginProjectId, binding.pluginProjectId)
  assert.equal(created.task.subWorkId, 'work-A')
  assert.deepEqual(registry.getBinding(binding.id)?.exportTaskIds, ['synthetic-task-A'])
  // 同授权重复请求、同版本新授权请求都复用原任务
  const replay = registry.requestExport(authorization, { taskId: 'synthetic-task-dup' })
  assert.equal(replay.ok, true)
  if (replay.ok) {
    assert.equal(replay.reused, true)
    assert.equal(replay.created, false)
    assert.equal(replay.taskId, 'synthetic-task-A')
  }
  const secondAuth = authorize(registry, binding, storyboard, confirmation, '2026-12-25T10:02:30.000Z')
  const reused = registry.requestExport(secondAuth, { taskId: 'synthetic-task-B' })
  assert.equal(reused.ok, true)
  if (reused.ok) {
    assert.equal(reused.reused, true)
    assert.equal(reused.taskId, 'synthetic-task-A')
  }
  assert.equal(registry.listTasks().length, 1)
  // 错作品、错任务、错版本回执拒绝，不改变任务
  const wrongWork = await registry.applyReceipt(receiptFor(created.task, { receiptId: 'wrong-work', subWorkId: 'work-B', status: 'running' }))
  assert.equal(wrongWork.ok, false)
  if (!wrongWork.ok) assert.equal(wrongWork.code, 'wrong-work-receipt')
  const wrongTask = await registry.applyReceipt(receiptFor(created.task, { receiptId: 'wrong-task', taskId: 'task-not-exist', status: 'running' }))
  assert.equal(wrongTask.ok, false)
  if (!wrongTask.ok) assert.equal(wrongTask.code, 'unknown-task')
  const wrongVersion = await registry.applyReceipt(receiptFor(created.task, { receiptId: 'wrong-version', storyboardVersion: 'sb-old', status: 'running' }))
  assert.equal(wrongVersion.ok, false)
  if (!wrongVersion.ok) assert.equal(wrongVersion.code, 'wrong-version-receipt')
  assert.equal(registry.getTask(created.taskId)?.status, 'requested')
  // 3 条错误草稿回读 + 3 条错误导出回执
  assert.equal(registry.getRejectedReceipts().length, 6)
  // 排队、执行分别记录
  const queued = await registry.applyReceipt(receiptFor(created.task, { receiptId: 'stage-queued', status: 'queued' }))
  assert.equal(queued.ok, true)
  if (queued.ok) {
    assert.equal(queued.status, 'queued')
    assert.equal(queued.deliverable, null)
  }
  const running = await registry.applyReceipt(receiptFor(created.task, { receiptId: 'stage-running', status: 'running' }))
  assert.equal(running.ok, true)
  if (running.ok) assert.equal(running.status, 'running')
  const task = registry.getTask(created.taskId)!
  assert.equal(task.stages.queued.recorded, true)
  assert.equal(task.stages.running.recorded, true)
  assert.equal(task.stages.failed.recorded, false)
  assert.equal(task.stages.succeeded.recorded, false)
  assert.equal(task.deliverable, null)
  // 状态未知：新授权也只复用原任务，不重导
  const unknown = await registry.applyReceipt(receiptFor(task, { receiptId: 'stage-unknown', status: 'unknown' }))
  assert.equal(unknown.ok, true)
  if (unknown.ok) {
    assert.equal(unknown.status, 'unknown')
    assert.equal(unknown.deliverable, null)
  }
  const authAfterUnknown = authorize(registry, binding, storyboard, confirmation, '2026-12-25T10:04:00.000Z')
  const retry = registry.requestExport(authAfterUnknown, { taskId: 'synthetic-task-retry' })
  assert.equal(retry.ok, true)
  if (retry.ok) {
    assert.equal(retry.reused, true)
    assert.equal(retry.created, false)
    assert.equal(retry.taskId, created.taskId)
  }
  assert.equal(registry.listTasks().length, 1)
  const inspect = registry.inspectOriginalTask(created.taskId)
  assert.equal(inspect.action, 'query-original-task')
  assert.equal(inspect.status, 'unknown')
  assert.equal(registry.getDeliverable(created.taskId), null)
  assert.equal(registry.listDeliverables().length, 0)
})
/* ------------------------------------------------------------------ */
/* 7. 成片文件回读：真实文件、拒绝越权、模拟分列                      */
/* ------------------------------------------------------------------ */
test('成片核验：真实文件回读通过才登记；空文件/错格式/越权/缺失/模拟均不登记', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-video-handoff-'))
  try {
    const authorized = join(root, 'authorized')
    const privateDir = join(root, 'private')
    await mkdir(authorized)
    await mkdir(privateDir)
    const good = join(authorized, 'final-A.mp4')
    const empty = join(authorized, 'empty.mp4')
    const webmNamedMp4 = join(authorized, 'wrong.mp4')
    const textFile = join(authorized, 'note.mp4')
    const outside = join(privateDir, 'secret.mp4')
    await writeFile(good, MP4_BYTES)
    await writeFile(empty, new Uint8Array())
    await writeFile(webmNamedMp4, WEBM_BYTES)
    await writeFile(textFile, Buffer.from('not a video container'))
    await writeFile(outside, MP4_BYTES)
    assert.equal(sniffVideoFormat(new Uint8Array(MP4_BYTES)), 'mp4')
    assert.equal(sniffVideoFormat(new Uint8Array(WEBM_BYTES)), 'webm')
    const registry = readyRegistry()
    const storyboard = makeStoryboard()
    const confirmation = confirm(storyboard)
    const binding = await bindReady(registry, storyboard, confirmation, { authorizedRoots: [authorized], subWorkId: 'work-A', targetFormat: 'mp4' })
    const authorization = authorize(registry, binding, storyboard, confirmation)
    const created = registry.requestExport(authorization, { taskId: 'task-file-check' })
    assert.equal(created.ok, true)
    if (!created.ok) throw new Error('expected ok')
    const task = created.task
    const succeed = (receiptId: string, filePath: string, format: 'mp4' | 'webm' = 'mp4', simulated = false) =>
      registry.applyReceipt(receiptFor(task, { receiptId, status: 'succeeded', simulated, file: { path: filePath, format } }))
    // 模拟成功：即使文件真实可读也不登记成片，任务真实状态不变
    const sim = await succeed('success-simulated', good, 'mp4', true)
    assert.equal(sim.ok, true)
    if (sim.ok) {
      assert.equal(sim.simulated, true)
      assert.equal(sim.deliverable, null)
      assert.equal(sim.status, 'requested')
    }
    assert.equal(registry.getDeliverable(task.id), null)
    assert.equal(registry.listDeliverables().length, 0)
    assert.equal(registry.getSimulatedEvidence().length, 1)
    const badFiles: readonly (readonly [string, string])[] = [
      ['success-empty', empty],
      ['success-webm', webmNamedMp4],
      ['success-text', textFile],
      ['success-outside', outside],
      ['success-missing', join(authorized, 'missing.mp4')],
    ]
    for (const [receiptId, filePath] of badFiles) {
      const res = await succeed(receiptId, filePath)
      assert.equal(res.ok, true, receiptId)
      if (res.ok) {
        assert.equal(res.status, 'unverified', receiptId)
        assert.equal(res.deliverable, null, receiptId)
      }
      assert.equal(registry.getDeliverable(task.id), null, receiptId)
    }
    // 回执声明的格式与目标格式不一致
    const declaredWrong = await registry.applyReceipt(receiptFor(task, { receiptId: 'success-declared-format', status: 'succeeded', file: { path: good, format: 'webm' } }))
    assert.equal(declaredWrong.ok, true)
    if (declaredWrong.ok) assert.equal(declaredWrong.status, 'unverified')
    // 直接核验文件探针：越权目录与 .. 穿越被拒绝
    const outsideCheck = await inspectVideoFile(fsProbe, { filePath: outside, targetFormat: 'mp4', authorizedRoots: [authorized] })
    assert.equal(outsideCheck.ok, false)
    if (!outsideCheck.ok) assert.equal(outsideCheck.code, 'outside-authorized-root')
    const traversalCheck = await inspectVideoFile(fsProbe, { filePath: join(authorized, '..', 'private', 'secret.mp4'), targetFormat: 'mp4', authorizedRoots: [authorized] })
    assert.equal(traversalCheck.ok, false)
    if (!traversalCheck.ok) assert.equal(traversalCheck.code, 'outside-authorized-root')
    const dirCheck = await inspectVideoFile(fsProbe, { filePath: authorized, targetFormat: 'mp4', authorizedRoots: [authorized] })
    assert.equal(dirCheck.ok, false)
    if (!dirCheck.ok) assert.equal(dirCheck.code, 'not-a-file')
    const missingCheck = await inspectVideoFile(fsProbe, { filePath: join(authorized, 'nope.mp4'), targetFormat: 'mp4', authorizedRoots: [authorized] })
    assert.equal(missingCheck.ok, false)
    if (!missingCheck.ok) assert.equal(missingCheck.code, 'not-found')
    const unreadableProbe: VideoFileProbe = {
      ...fsProbe,
      readFile: async () => {
        throw Object.assign(new Error('permission denied'), { code: 'EACCES' })
      },
    }
    const unreadableCheck = await inspectVideoFile(unreadableProbe, { filePath: good, targetFormat: 'mp4', authorizedRoots: [authorized] })
    assert.equal(unreadableCheck.ok, false)
    if (!unreadableCheck.ok) assert.equal(unreadableCheck.code, 'not-readable')
    // 真实成功回执 + 文件可读：登记可打开成片
    const success = await succeed('success-real', good)
    assert.equal(success.ok, true)
    if (!success.ok) throw new Error('expected ok')
    assert.equal(success.status, 'succeeded')
    assert.ok(success.deliverable)
    const deliverable = success.deliverable!
    assert.equal(deliverable.openable, true)
    assert.equal(deliverable.format, 'mp4')
    assert.equal(deliverable.byteSize, MP4_BYTES.byteLength)
    assert.equal(deliverable.filePath, normalizePathForTest(await realpath(good)))
    assert.equal(deliverable.storyboardVersion, storyboard.version)
    assert.equal(deliverable.taskId, task.id)
    assert.equal(deliverable.evidence, 'plugin-success-receipt+file-readback')
    assert.deepEqual(registry.getDeliverable(task.id), deliverable)
    assert.equal(registry.listDeliverables().length, 1)
    assert.equal(registry.getTask(task.id)?.stages.succeeded.recorded, true)
    // 迟到的成功回执不会重复登记
    const late = await succeed('success-real-late', good)
    assert.equal(late.ok, true)
    if (late.ok) {
      assert.equal(late.ignored, true)
      assert.equal(late.deliverable?.id, deliverable.id)
    }
    assert.equal(registry.listDeliverables().length, 1)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
/* ------------------------------------------------------------------ */
/* 8. 一工程两作品：A 成功、B 失败                                    */
/* ------------------------------------------------------------------ */
test('一工程两作品：A 成功登记成片，B 失败单列原因，错作品回执不串单', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-video-two-works-'))
  try {
    const authorized = join(root, 'authorized')
    await mkdir(authorized)
    const fileA = join(authorized, 'qingbei-A.mp4')
    await writeFile(fileA, MP4_BYTES)
    const registry = readyRegistry()
    const storyboard = makeStoryboard()
    const confirmation = confirm(storyboard)
    const bindingA = await bindReady(registry, storyboard, confirmation, { subWorkId: 'work-A', title: '青杯 A 稿', authorizedRoots: [authorized] })
    const bindingB = await bindReady(registry, storyboard, confirmation, { subWorkId: 'work-B', title: '青杯 B 稿', authorizedRoots: [authorized] })
    assert.equal(bindingA.pluginProjectId, bindingB.pluginProjectId)
    const taskA = registry.requestExport(authorize(registry, bindingA, storyboard, confirmation), { taskId: 'task-A' })
    const taskB = registry.requestExport(authorize(registry, bindingB, storyboard, confirmation, '2026-12-25T10:02:10.000Z'), { taskId: 'task-B' })
    assert.equal(taskA.ok, true)
    assert.equal(taskB.ok, true)
    if (!taskA.ok || !taskB.ok) throw new Error('export request failed')
    assert.equal(registry.listTasks().length, 2)
    // 把 A 的子作品身份套在 B 的任务上：错作品回执拒绝
    const cross = await registry.applyReceipt(receiptFor(taskB.task, { receiptId: 'cross-A-on-B', status: 'succeeded', subWorkId: 'work-A', file: { path: fileA, format: 'mp4' } }))
    assert.equal(cross.ok, false)
    if (!cross.ok) assert.equal(cross.code, 'wrong-work-receipt')
    assert.equal(registry.getTask(taskB.task.id)?.status, 'requested')
    assert.equal(registry.getDeliverable(taskB.task.id), null)
    // A：排队 → 执行 → 成功，登记成片
    await registry.applyReceipt(receiptFor(taskA.task, { receiptId: 'A-queued', status: 'queued' }))
    const aRunning = await registry.applyReceipt(receiptFor(taskA.task, { receiptId: 'A-running', status: 'running' }))
    assert.equal(aRunning.ok, true)
    const aSuccess = await registry.applyReceipt(receiptFor(taskA.task, { receiptId: 'A-succeeded', status: 'succeeded', file: { path: fileA, format: 'mp4' } }))
    assert.equal(aSuccess.ok, true)
    if (!aSuccess.ok) throw new Error('expected ok')
    assert.equal(aSuccess.status, 'succeeded')
    assert.equal(aSuccess.deliverable?.subWorkId, 'work-A')
    assert.equal(aSuccess.deliverable?.filePath, normalizePathForTest(await realpath(fileA)))
    // B：失败，原因单列，无成片
    const bFail = await registry.applyReceipt(receiptFor(taskB.task, { receiptId: 'B-failed', status: 'failed', error: '插件编码器不可用（合成）' }))
    assert.equal(bFail.ok, true)
    if (!bFail.ok) throw new Error('expected ok')
    assert.equal(bFail.status, 'failed')
    assert.equal(bFail.deliverable, null)
    const taskBAfter = registry.getTask(taskB.task.id)!
    assert.equal(taskBAfter.statusNote, '导出失败：插件编码器不可用（合成）')
    assert.equal(taskBAfter.stages.failed.recorded, true)
    assert.equal(taskBAfter.stages.succeeded.recorded, false)
    assert.equal(registry.getDeliverable(taskB.task.id), null)
    assert.equal(registry.listDeliverables().length, 1)
    assert.equal(registry.getDeliverable(taskA.task.id)?.subWorkId, 'work-A')
    // B 已知失败后，新的明确授权可重试；A 已成功则复用原任务
    const retried = registry.requestExport(authorize(registry, bindingB, storyboard, confirmation, '2026-12-25T10:05:00.000Z'), { taskId: 'task-B-retry' })
    assert.equal(retried.ok, true)
    if (retried.ok) {
      assert.equal(retried.created, true)
      assert.equal(retried.taskId, 'task-B-retry')
    }
    const reusedA = registry.requestExport(authorize(registry, bindingA, storyboard, confirmation, '2026-12-25T10:05:10.000Z'), { taskId: 'task-A-again' })
    assert.equal(reusedA.ok, true)
    if (reusedA.ok) {
      assert.equal(reusedA.reused, true)
      assert.equal(reusedA.taskId, 'task-A')
    }
    assert.equal(registry.listTasks().length, 3)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
/* ------------------------------------------------------------------ */
/* 9. 工程移走：只重定位，不认领同名                                  */
/* ------------------------------------------------------------------ */
test('工程移走：只提示重定位，不认领同名新工程，恢复后保留任务与成片引用', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-video-relocate-'))
  try {
    const authorized = join(root, 'authorized')
    await mkdir(authorized)
    const file = join(authorized, 'A.mp4')
    await writeFile(file, MP4_BYTES)
    const registry = readyRegistry()
    const storyboard = makeStoryboard()
    const confirmation = confirm(storyboard)
    const binding = await bindReady(registry, storyboard, confirmation, { subWorkId: 'work-A', location: '/synthetic/projects/qingbei-old', authorizedRoots: [authorized] })
    const authorization = authorize(registry, binding, storyboard, confirmation)
    const created = registry.requestExport(authorization, { taskId: 'task-before-move' })
    assert.equal(created.ok, true)
    if (!created.ok) throw new Error('expected ok')
    await registry.applyReceipt(receiptFor(created.task, { receiptId: 'move-running', status: 'running' }))
    const missing = registry.reportProjectMissing(binding.id, '工程目录已移走（合成）')
    assert.equal(missing.ok, true)
    const relocatedState = registry.getBinding(binding.id)!
    assert.equal(relocatedState.status, 'needs-relocation')
    assert.equal(relocatedState.location, '/synthetic/projects/qingbei-old')
    assert.deepEqual(relocatedState.exportTaskIds, ['task-before-move'])
    // 待重定位期间不能授权或发起新导出
    const approveBlocked = registry.approveExport(binding.id, storyboard, confirmation, { approvedBy: 'user-owner', approvedAt: '2026-12-25T10:06:00.000Z' })
    assert.equal(approveBlocked.ok, false)
    if (!approveBlocked.ok) assert.equal(approveBlocked.code, 'project-needs-relocation')
    const exportBlocked = registry.requestExport(authorization, { taskId: 'task-while-missing' })
    assert.equal(exportBlocked.ok, false)
    if (!exportBlocked.ok) assert.equal(exportBlocked.code, 'project-needs-relocation')
    assert.equal(registry.listTasks().length, 1)
    // 同名新工程（工程 ID 或身份不同）拒绝认领，不覆盖原位置
    const sameNameNewProject = registry.relocateProject(binding.id, { location: '/synthetic/projects/qingbei-new', pluginProjectId: 'plugin-proj-qingbei-new', projectIdentity: binding.projectIdentity, title: '青杯 A 稿' })
    assert.equal(sameNameNewProject.ok, false)
    if (!sameNameNewProject.ok) assert.equal(sameNameNewProject.code, 'identity-mismatch')
    const sameIdWrongIdentity = registry.relocateProject(binding.id, { location: '/synthetic/projects/qingbei-new', pluginProjectId: binding.pluginProjectId, projectIdentity: 'identity-new-project', title: '青杯 A 稿' })
    assert.equal(sameIdWrongIdentity.ok, false)
    if (!sameIdWrongIdentity.ok) assert.equal(sameIdWrongIdentity.code, 'identity-mismatch')
    assert.equal(registry.getBinding(binding.id)?.status, 'needs-relocation')
    assert.equal(registry.getBinding(binding.id)?.location, '/synthetic/projects/qingbei-old')
    // 原身份核实后重定位：只改位置并恢复引用，不新建工程或任务
    const restored = registry.relocateProject(binding.id, { location: '/synthetic/projects/qingbei-moved', pluginProjectId: binding.pluginProjectId, projectIdentity: binding.projectIdentity, title: '青杯 A 稿（同名）' })
    assert.equal(restored.ok, true)
    if (restored.ok) {
      assert.equal(restored.moved, true)
      assert.equal(restored.binding.status, 'active')
      assert.equal(restored.binding.location, '/synthetic/projects/qingbei-moved')
    }
    const finalBinding = registry.getBinding(binding.id)!
    assert.equal(finalBinding.relocationHistory.length, 1)
    assert.equal(finalBinding.relocationHistory[0].from, '/synthetic/projects/qingbei-old')
    assert.equal(finalBinding.relocationHistory[0].to, '/synthetic/projects/qingbei-moved')
    assert.equal(registry.listBindings().length, 1)
    assert.equal(registry.listTasks().length, 1)
    assert.deepEqual(finalBinding.exportTaskIds, ['task-before-move'])
    // 移动前已执行的任务仍可回执并登记成片（文件真实可读）
    const done = await registry.applyReceipt(receiptFor(created.task, { receiptId: 'move-succeeded', status: 'succeeded', file: { path: file, format: 'mp4' } }))
    assert.equal(done.ok, true)
    if (!done.ok) throw new Error('expected ok')
    assert.equal(done.status, 'succeeded')
    assert.equal(done.deliverable?.subWorkId, 'work-A')
    assert.equal(registry.listDeliverables().length, 1)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
/* ------------------------------------------------------------------ */
/* 10. 插件停用与恢复、升级复核                                       */
/* ------------------------------------------------------------------ */
test('插件停用与恢复：停用禁新调用但保留引用，恢复重验后继续，升级需复核重绑', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-video-plugin-'))
  try {
    const authorized = join(root, 'authorized')
    await mkdir(authorized)
    const file = join(authorized, 'A.mp4')
    await writeFile(file, MP4_BYTES)
    const registry = readyRegistry()
    const storyboard = makeStoryboard()
    const confirmation = confirm(storyboard)
    const binding = await bindReady(registry, storyboard, confirmation, { subWorkId: 'work-A', authorizedRoots: [authorized] })
    const oldFingerprint = binding.verificationFingerprint
    const authorization = authorize(registry, binding, storyboard, confirmation)
    const unusedAuth = authorize(registry, binding, storyboard, confirmation, '2026-12-25T10:02:30.000Z')
    const created = registry.requestExport(authorization, { taskId: 'task-disable' })
    assert.equal(created.ok, true)
    if (!created.ok) throw new Error('expected ok')
    await registry.applyReceipt(receiptFor(created.task, { receiptId: 'disable-running', status: 'running' }))
    // 停用：禁止新授权、新导出、新绑定，但保留原绑定与任务
    const disabled = registry.verify(installation({ enabled: false }))
    assert.equal(disabled.state, 'disabled')
    assert.equal(disabled.autoCallAllowed, false)
    assert.equal(disabled.fingerprint, oldFingerprint)
    const approveWhileDisabled = registry.approveExport(binding.id, storyboard, confirmation, { approvedBy: 'user-owner', approvedAt: '2026-12-25T10:07:00.000Z' })
    assert.equal(approveWhileDisabled.ok, false)
    if (!approveWhileDisabled.ok) assert.equal(approveWhileDisabled.code, 'adapter-not-ready')
    const exportWhileDisabled = registry.requestExport(unusedAuth, { taskId: 'task-while-disabled' })
    assert.equal(exportWhileDisabled.ok, false)
    if (!exportWhileDisabled.ok) assert.equal(exportWhileDisabled.code, 'adapter-not-ready')
    const bindWhileDisabled = registry.bindProject(bindArgs(storyboard, confirmation, { subWorkId: 'work-B', authorizedRoots: [authorized] }))
    assert.equal(bindWhileDisabled.ok, false)
    if (!bindWhileDisabled.ok) assert.equal(bindWhileDisabled.code, 'adapter-not-ready')
    assert.equal(registry.listBindings().length, 1)
    assert.deepEqual(registry.getBinding(binding.id)?.exportTaskIds, ['task-disable'])
    // 停用前已执行的任务，其回执仍可核验并登记成片（保留交付引用，不是新调用）
    const completedWhileDisabled = await registry.applyReceipt(receiptFor(created.task, { receiptId: 'disable-succeeded', status: 'succeeded', file: { path: file, format: 'mp4' } }))
    assert.equal(completedWhileDisabled.ok, true)
    if (!completedWhileDisabled.ok) throw new Error('expected ok')
    assert.equal(completedWhileDisabled.status, 'succeeded')
    assert.equal(completedWhileDisabled.deliverable?.subWorkId, 'work-A')
    assert.equal(registry.listDeliverables().length, 1)
    // 恢复：重新核验，指纹不变，旧绑定继续可用；可绑定并导出另一作品
    assert.equal(registry.verify(installation()).state, 'linkable')
    const restoredBinding = await bindReady(registry, storyboard, confirmation, { subWorkId: 'work-B', authorizedRoots: [authorized] })
    const restoredExport = registry.requestExport(authorize(registry, restoredBinding, storyboard, confirmation, '2026-12-25T10:08:00.000Z'), { taskId: 'task-after-restore' })
    assert.equal(restoredExport.ok, true)
    if (restoredExport.ok) {
      assert.equal(restoredExport.created, true)
      assert.equal(restoredExport.taskId, 'task-after-restore')
    }
    // 升级：需重新核验；旧指纹绑定在重绑前被要求复核
    const staleAuth = authorize(registry, binding, storyboard, confirmation, '2026-12-25T10:09:00.000Z')
    const upgraded = registry.verify(installation({ version: '2.2.0' }))
    assert.equal(upgraded.state, 'linkable')
    assert.notEqual(upgraded.fingerprint, oldFingerprint)
    const staleApprove = registry.approveExport(binding.id, storyboard, confirmation, { approvedBy: 'user-owner', approvedAt: '2026-12-25T10:09:30.000Z' })
    assert.equal(staleApprove.ok, false)
    if (!staleApprove.ok) assert.equal(staleApprove.code, 'binding-needs-review')
    const staleExport = registry.requestExport(staleAuth, { taskId: 'task-stale-upgrade' })
    assert.equal(staleExport.ok, false)
    if (!staleExport.ok) assert.equal(staleExport.code, 'binding-needs-review')
    assert.equal(registry.getBinding(binding.id)?.pluginVersion, '2.1.0')
    // 复核重绑（相同稳定 ID、相同版本、新指纹）→ 更新绑定版本，不新建绑定
    const rebound = registry.bindProject(bindArgs(storyboard, confirmation, { subWorkId: 'work-A', authorizedRoots: [authorized] }))
    assert.equal(rebound.ok, true)
    if (rebound.ok) {
      assert.equal(rebound.updated, true)
      assert.equal(rebound.binding.id, binding.id)
      assert.equal(rebound.binding.pluginVersion, '2.2.0')
      assert.equal(rebound.binding.verificationFingerprint, upgraded.fingerprint)
    }
    assert.equal(registry.listBindings().length, 2)
    assert.equal(authorize(registry, binding, storyboard, confirmation, '2026-12-25T10:10:00.000Z').bindingId, binding.id)
    // 交付引用不因升级或停用丢失
    assert.equal(registry.listDeliverables().length, 1)
    assert.equal(registry.verify(installation({ enabled: false, version: '2.2.0' })).state, 'disabled')
    assert.equal(registry.getDeliverable(created.taskId)?.subWorkId, 'work-A')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})