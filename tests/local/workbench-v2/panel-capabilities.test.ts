import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { STUDIO_ACTIONS, STUDIO_PAGES } from '../../../shared/studio-actions.ts'
import { visualFields } from '../../../shared/studio-domains/visual.ts'
import {
  PANEL_CAPABILITY_KINDS,
  PANEL_GROUPS,
  PanelCapabilityError,
  PREVIEW_PROHIBITED,
  assertPanelCapability,
  assertPanelRegistryCoverage,
  buildPanelCapabilityMatrix,
  panelCapabilityResolver,
  panelGroupOf,
  parsePanelRegistry,
  resolvePanelCapability,
  type PanelAuthorization,
  type PanelCapabilityKind,
  type PanelCapabilityMatrix,
  type PanelCapabilityRequest,
  type PanelGroupDefinition,
  type PanelGroupId,
} from '../../../shared/studio-panel-capabilities.ts'

const REGISTRY_PATH = fileURLToPath(new URL('../../../config/panel-registry.json', import.meta.url))
const RAW = JSON.parse(readFileSync(REGISTRY_PATH, 'utf8')) as {
  schemaVersion: number
  panels: Array<Record<string, unknown>>
}
const registry = parsePanelRegistry(RAW)
const matrix: PanelCapabilityMatrix = buildPanelCapabilityMatrix(RAW)

const FULL_AUTH: PanelAuthorization = {
  verified: true,
  capabilities: [...PANEL_CAPABILITY_KINDS],
  downstreamRecheckVerified: true,
}

function auth(patch: Partial<PanelAuthorization> = {}): PanelAuthorization {
  return { ...FULL_AUTH, ...patch }
}

function request(
  panelId: string,
  capability: PanelCapabilityKind,
  patch: Partial<PanelCapabilityRequest> = {},
): PanelCapabilityRequest {
  return { panelId, capability, authorization: auth(), ...patch }
}

function resolve(
  panelId: string,
  capability: PanelCapabilityKind,
  patch: Partial<PanelCapabilityRequest> = {},
) {
  return resolvePanelCapability(request(panelId, capability, patch), { matrix })
}

function targetFor(panelId: string): Pick<PanelCapabilityRequest, 'targetType' | 'screenCount' | 'located'> {
  const group = panelGroupOf(panelId)
  if (group === 'dossier') return { targetType: 'field' }
  if (group === 'content') return { targetType: 'candidate' }
  if (group === 'script') return { targetType: 'sentence', located: true }
  if (group === 'visual') return { targetType: visualFields(panelId, 1)[0][0], screenCount: 1 }
  if (group === 'review') return { targetType: 'review-opinion' }
  return { targetType: 'object-summary' }
}

function actionFor(panelId: string): string | undefined {
  const group = panelGroupOf(panelId)
  if (group === 'review' || group === 'management') return undefined
  return STUDIO_ACTIONS.find((action) => action.pageId === panelId && action.kind === 'skill-ai')?.actionId
}

function allowedWrite(panelId: string, capability: 'propose' | 'write'): PanelCapabilityRequest {
  return request(panelId, capability, {
    ...targetFor(panelId),
    actionId: actionFor(panelId),
    revision: 3,
    expectedRevision: 3,
    authorization: auth(),
  })
}

test('登记表全集：28 个生产面板 + preview-host + 27 个 preview:* 全部解析', () => {
  assert.equal(RAW.schemaVersion, 1)
  assert.equal(registry.production.length, 28)
  assert.equal(registry.previews.length, 28)
  assert.equal(registry.previews.filter((panel) => panel.kind === 'preview-host').length, 1)
  assert.equal(registry.previews.filter((panel) => panel.id.startsWith('preview:')).length, 27)
  assert.equal(matrix.panels.length, 56)
  assert.equal(matrix.byId.size, 56)
  assert.equal(matrix.previewIds.length, 28)
})

test('生产面板六组唯一且无遗漏：3/5/4/4/2/10', () => {
  const expected: Record<PanelGroupId, number> = {
    dossier: 3, content: 5, script: 4, visual: 4, review: 2, management: 10,
  }
  assert.deepEqual(PANEL_GROUPS.map((group) => group.id), Object.keys(expected))
  const grouped = PANEL_GROUPS.flatMap((group) => group.panelIds)
  assert.equal(grouped.length, 28)
  assert.equal(new Set(grouped).size, 28)
  assert.deepEqual([...grouped].sort(), registry.production.map((panel) => panel.id).sort())
  for (const group of PANEL_GROUPS) {
    assert.equal(group.panelIds.length, expected[group.id])
    assert.ok(group.representative.length > 0)
    assert.ok(group.forbidden.length > 0)
    assert.equal(group.read.allowed, true)
    assert.equal(group.archive.allowed, false)
    for (const capability of ['propose', 'write'] as const) {
      assert.equal(group[capability].allowed, group.id !== 'management')
    }
    for (const id of group.panelIds) {
      assert.equal(panelGroupOf(id), group.id)
      assert.equal(matrix.byId.get(id)?.group, group.id)
      assert.equal(matrix.byId.get(id)?.offline, false)
    }
  }
})

test('preview-host 与 27 个 preview:* 逐项离线：无真实会话、模型、持久化或支付', () => {
  for (const panel of registry.previews) {
    const entry = matrix.byId.get(panel.id)
    assert.ok(entry, panel.id)
    assert.equal(entry.offline, true, panel.id)
    assert.equal(entry.group, null, panel.id)
    assert.equal(entry.groupLabel, '离线预览', panel.id)
    assert.equal(entry.actions.length, 0, panel.id)
    assert.deepEqual([...entry.prohibited], [...PREVIEW_PROHIBITED], panel.id)
    for (const kind of PANEL_CAPABILITY_KINDS) {
      assert.equal(entry.capabilities[kind].allowed, false, `${panel.id}:${kind}`)
      assert.match(entry.capabilities[kind].reason ?? '', /离线预览/, `${panel.id}:${kind}`)
      const result = resolvePanelCapability(request(panel.id, kind, {
        targetType: 'candidate', actionId: 'titles:generate', revision: 1, expectedRevision: 1,
      }), { matrix })
      assert.equal(result.allowed, false, `${panel.id}:${kind}`)
      assert.equal(result.code, 'OFFLINE_PREVIEW_ONLY', `${panel.id}:${kind}`)
      assert.equal(result.offline, true)
      assert.equal(result.autoArchive, false)
    }
  }
  assert.equal(resolve('preview-host', 'read', { targetType: 'task' }).code, 'OFFLINE_PREVIEW_ONLY')
})

test('登记表新增、漏登、重复、预览越组均阻断；新增预览自动离线', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'no996-panel-capabilities-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const clone = () => structuredClone(RAW)
  const write = (name: string, value: unknown): string => {
    const file = join(dir, name)
    writeFileSync(file, JSON.stringify(value), 'utf8')
    return file
  }

  const extra = clone()
  extra.panels.push({ id: 'preview:extra', label: '新增预览', kind: 'preview', previewGroup: 'operations' })
  const extraMatrix = buildPanelCapabilityMatrix(readFileSync(write('extra.json', extra), 'utf8'))
  assert.equal(extraMatrix.byId.get('preview:extra')?.offline, true)
  assert.equal(extraMatrix.byId.get('preview:extra')?.capabilities.write.allowed, false)

  const duplicate = clone()
  duplicate.panels.push({ ...duplicate.panels[0] })
  assert.throws(() => parsePanelRegistry(duplicate), /PANEL_REGISTRY_DUPLICATE/)

  const ungrouped = clone()
  ungrouped.panels.push({ id: 'new-studio', label: '新面板', kind: 'studio' })
  assert.throws(() => parsePanelRegistry(ungrouped), /PANEL_UNGROUPED/)

  const missing = clone()
  missing.panels = missing.panels.filter((panel) => panel.id !== 'titles')
  assert.throws(() => parsePanelRegistry(missing), /PANEL_MISSING/)

  const previewInGroup: readonly PanelGroupDefinition[] = PANEL_GROUPS.map((group) =>
    group.id === 'content' ? { ...group, panelIds: [...group.panelIds, 'preview:titles'] } : group)
  assert.throws(() => assertPanelRegistryCoverage(registry, previewInGroup), /PANEL_GROUP_HAS_PREVIEW/)

  const duplicateGroup: readonly PanelGroupDefinition[] = PANEL_GROUPS.map((group) =>
    group.id === 'content' ? { ...group, panelIds: [...group.panelIds, 'titles'] } : group)
  assert.throws(() => assertPanelRegistryCoverage(registry, duplicateGroup), /PANEL_GROUP_DUPLICATE/)

  const oldVersion = clone()
  oldVersion.schemaVersion = 2
  assert.throws(() => parsePanelRegistry(oldVersion), /PANEL_REGISTRY_VERSION/)
})

test('覆盖全部声明动作：每个动作的面板绑定、提议与确认写入均不误报成功', () => {
  const totalBindings = matrix.panels.reduce((sum, entry) => sum + entry.actions.length, 0)
  assert.equal(totalBindings, STUDIO_ACTIONS.length)
  assert.deepEqual(
    Object.keys(STUDIO_PAGES).sort(),
    [...new Set(STUDIO_ACTIONS.map((action) => action.pageId))].sort(),
  )
  const seen = new Set<string>()
  for (const action of STUDIO_ACTIONS) {
    const entry = matrix.byId.get(action.pageId)
    assert.ok(entry, `动作 ${action.actionId} 的面板未登记`)
    assert.equal(entry.offline, false)
    const binding = entry.actions.find((item) => item.actionId === action.actionId)
    assert.ok(binding, `动作 ${action.actionId} 未绑定`)
    assert.equal(binding.kind, action.kind)
    assert.equal(binding.label, action.label)
    assert.equal(seen.has(action.actionId), false)
    seen.add(action.actionId)

    const group = panelGroupOf(action.pageId)
    const shouldAllow = action.kind === 'skill-ai' && group !== 'management'
    assert.equal(binding.proposeAllowed, shouldAllow, action.actionId)
    assert.equal(binding.writeAllowed, shouldAllow, action.actionId)

    const target = targetFor(action.pageId)
    for (const capability of ['propose', 'write'] as const) {
      const result = resolvePanelCapability(request(action.pageId, capability, {
        ...target, actionId: action.actionId, revision: 4, expectedRevision: 4,
      }), { matrix })
      if (shouldAllow) {
        assert.equal(result.allowed, true, `${action.actionId}:${capability} ${result.code} ${result.reason}`)
        assert.equal(result.code, 'ALLOWED')
        assert.equal(result.confirmationRequired, capability === 'propose')
        assert.equal(result.readBackRequired, capability === 'write')
      } else if (action.kind === 'blocked') {
        assert.equal(result.allowed, false, action.actionId)
        assert.equal(result.code, 'ACTION_BLOCKED', action.actionId)
        assert.ok(result.reason?.includes(action.reason), action.actionId)
      } else if (group === 'management') {
        assert.equal(result.allowed, false, action.actionId)
        assert.equal(result.code, 'PANEL_READ_ONLY', action.actionId)
      } else {
        assert.equal(result.allowed, false, action.actionId)
        assert.equal(result.code, 'ACTION_NOT_PROPOSABLE', action.actionId)
      }
    }
  }
  assert.equal(seen.size, STUDIO_ACTIONS.length)
})

test('面板 ID 不等于动作 ID：未知、跨面板、本地与缺失动作一律拒绝', () => {
  const base = { targetType: 'candidate', revision: 2, expectedRevision: 2, authorization: auth() }
  assert.equal(resolvePanelCapability(
    { panelId: 'titles', capability: 'propose', actionId: 'titles', ...base }, { matrix }).code, 'ACTION_IS_PANEL_ID')
  assert.equal(resolvePanelCapability(
    { panelId: 'titles', capability: 'propose', actionId: 'copy:generate', ...base }, { matrix }).code, 'ACTION_PANEL_MISMATCH')
  assert.equal(resolvePanelCapability(
    { panelId: 'titles', capability: 'propose', actionId: 'titles:make-magic', ...base }, { matrix }).code, 'ACTION_UNKNOWN')
  assert.equal(resolvePanelCapability(
    { panelId: 'titles', capability: 'propose', ...base }, { matrix }).code, 'ACTION_REQUIRED')
  assert.equal(resolvePanelCapability(
    { panelId: 'titles', capability: 'propose', actionId: 'titles:save', ...base }, { matrix }).code, 'ACTION_NOT_PROPOSABLE')
  assert.equal(resolvePanelCapability(
    { panelId: 'titles', capability: 'propose', actionId: 'moments:publish', ...base }, { matrix }).code, 'ACTION_PANEL_MISMATCH')

  const blocked = resolvePanelCapability(
    { panelId: 'moments', capability: 'propose', actionId: 'moments:publish', ...base }, { matrix })
  assert.equal(blocked.allowed, false)
  assert.equal(blocked.code, 'ACTION_BLOCKED')
  assert.match(blocked.reason ?? '', /未接入平台发布/)

  assert.equal(resolve('unknown-panel', 'read', { targetType: 'task' }).code, 'PANEL_UNKNOWN')
  assert.equal(resolve('', 'read', { targetType: 'task' }).code, 'PANEL_UNKNOWN')
  assert.equal(resolve('titles', 'publish' as PanelCapabilityKind, { targetType: 'candidate' }).code, 'CAPABILITY_INVALID')
})

test('当前授权校验：缺失、未核验、只读、能力/面板/目标范围与拒绝原因', () => {
  const base = {
    panelId: 'titles', capability: 'propose' as const, targetType: 'candidate',
    actionId: 'titles:generate', revision: 2, expectedRevision: 2,
  }
  assert.equal(resolvePanelCapability(base, { matrix }).code, 'AUTHORIZATION_REQUIRED')
  assert.equal(resolvePanelCapability({ ...base, authorization: auth({ verified: false }) }, { matrix }).code, 'AUTHORIZATION_UNVERIFIED')
  assert.equal(resolvePanelCapability({ ...base, authorization: auth({ capabilities: ['read'] }) }, { matrix }).code, 'AUTHORIZATION_DENIED')
  assert.equal(resolvePanelCapability({ ...base, authorization: auth({ readOnly: true }) }, { matrix }).code, 'AUTHORIZATION_READ_ONLY')
  assert.equal(resolvePanelCapability({ ...base, authorization: auth({ panelIds: ['copy'] }) }, { matrix }).code, 'AUTHORIZATION_DENIED')
  assert.equal(resolvePanelCapability({ ...base, authorization: auth({ targetTypes: ['selection'] }) }, { matrix }).code, 'AUTHORIZATION_DENIED')
  assert.equal(resolvePanelCapability(
    { ...base, authorization: auth({ panelIds: ['titles'], targetTypes: ['candidate'] }) }, { matrix }).code, 'ALLOWED')

  assert.equal(resolvePanelCapability(
    { panelId: 'titles', capability: 'read', targetType: 'candidate' }, { matrix }).code, 'AUTHORIZATION_REQUIRED')
  assert.equal(resolvePanelCapability({
    panelId: 'titles', capability: 'read', targetType: 'candidate',
    authorization: auth({ capabilities: ['propose', 'write'] }),
  }, { matrix }).code, 'AUTHORIZATION_DENIED')
  assert.equal(resolve('titles', 'read', { targetType: 'candidate' }).allowed, true)
  assert.equal(resolve('titles', 'read', { targetType: 'candidate', authorization: auth({ readOnly: true }) }).allowed, true)
})

test('修订校验：缺失、非法、错版本阻断；只读可带合法修订并核对一致性', () => {
  const base = { panelId: 'titles', capability: 'write' as const, targetType: 'candidate', actionId: 'titles:rewrite' }
  assert.equal(resolvePanelCapability({ ...base, authorization: auth() }, { matrix }).code, 'REVISION_REQUIRED')
  assert.equal(resolvePanelCapability({ ...base, revision: 2, authorization: auth() }, { matrix }).code, 'REVISION_REQUIRED')
  for (const revision of [0, -1, 1.5, Number.NaN]) {
    assert.equal(resolvePanelCapability(
      { ...base, revision, expectedRevision: revision, authorization: auth() }, { matrix }).code, 'REVISION_INVALID')
  }
  const stale = resolvePanelCapability(
    { ...base, revision: 3, expectedRevision: 2, authorization: auth() }, { matrix })
  assert.equal(stale.allowed, false)
  assert.equal(stale.code, 'REVISION_CONFLICT')
  assert.match(stale.reason ?? '', /3.*2/)

  const ok = resolvePanelCapability(
    { ...base, revision: 3, expectedRevision: 3, authorization: auth() }, { matrix })
  assert.equal(ok.allowed, true)
  assert.equal(ok.revision, 3)
  assert.equal(ok.expectedRevision, 3)
  assert.equal(resolve('titles', 'read', { targetType: 'candidate', revision: 2, expectedRevision: 1 }).code, 'REVISION_CONFLICT')
  assert.equal(resolve('titles', 'read', { targetType: 'candidate', revision: 0 }).code, 'REVISION_INVALID')
})

test('六组目标类型：所选字段/候选/可定位句子/visualFields/审核意见/只读摘要', () => {
  const base = { revision: 2, expectedRevision: 2, authorization: auth() }

  assert.equal(resolve('persona', 'read', { ...base, targetType: 'draft' }).allowed, true)
  assert.equal(resolve('persona', 'write', { ...base, targetType: 'draft', actionId: 'persona:intro' }).code, 'TARGET_NOT_ALLOWED')
  assert.equal(resolve('persona', 'write', { ...base, targetType: 'field', actionId: 'persona:intro' }).allowed, true)

  assert.equal(resolve('copy', 'read', { ...base, targetType: 'content' }).allowed, true)
  assert.equal(resolve('copy', 'write', { ...base, targetType: 'content', actionId: 'copy:generate' }).code, 'TARGET_NOT_ALLOWED')
  assert.equal(resolve('wechat-article', 'write', {
    ...base, targetType: 'selection', actionId: 'wechat-article:rewrite',
  }).allowed, true)

  assert.equal(resolve('video-script', 'write', {
    ...base, targetType: 'script', actionId: 'video-script:rewrite', located: true,
  }).code, 'TARGET_NOT_ALLOWED')
  assert.equal(resolve('video-script', 'write', {
    ...base, targetType: 'sentence', actionId: 'video-script:rewrite', located: false,
  }).code, 'TARGET_NOT_LOCATED')
  assert.equal(resolve('video-script', 'propose', {
    ...base, targetType: 'sentence', actionId: 'video-script:rewrite',
  }).code, 'TARGET_NOT_LOCATED')
  assert.equal(resolve('video-script', 'write', {
    ...base, targetType: 'sentence', actionId: 'video-script:rewrite', located: true,
  }).allowed, true)

  assert.equal(resolve('posters', 'read', { ...base, targetType: 'visual-plan' }).allowed, true)
  assert.equal(resolve('posters', 'write', { ...base, targetType: 'topic', actionId: 'posters:plan' }).allowed, true)
  assert.equal(resolve('posters', 'write', {
    ...base, targetType: 'keepFeatures', actionId: 'posters:plan',
  }).code, 'TARGET_NOT_ALLOWED')
  assert.equal(resolve('detail-page', 'write', {
    ...base, targetType: 'screen:0:title', actionId: 'detail-page:plan',
  }).code, 'TARGET_INVALID')
  assert.equal(resolve('detail-page', 'write', {
    ...base, targetType: 'screen:1:copy', actionId: 'detail-page:plan', screenCount: 2,
  }).allowed, true)
  assert.equal(resolve('detail-page', 'write', {
    ...base, targetType: 'screen:2:copy', actionId: 'detail-page:plan', screenCount: 2,
  }).code, 'TARGET_NOT_ALLOWED')
  assert.equal(resolve('poster-remake', 'write', {
    ...base, targetType: 'replaceText', actionId: 'poster-remake:rewrite',
  }).allowed, true)

  assert.equal(resolve('legal', 'read', { ...base, targetType: 'pending-version' }).allowed, true)
  assert.equal(resolve('legal', 'write', { ...base, targetType: 'pending-version' }).code, 'TARGET_NOT_ALLOWED')
  assert.equal(resolve('legal', 'write', { ...base, targetType: 'review-opinion' }).allowed, true)
  assert.equal(resolve('business', 'propose', { ...base, targetType: 'review-opinion' }).allowed, true)

  assert.equal(resolve('tasks', 'read', { ...base, targetType: 'task' }).allowed, true)
  assert.equal(resolve('tasks', 'read', { ...base, targetType: 'field' }).code, 'TARGET_NOT_ALLOWED')
  assert.equal(resolve('tasks', 'write', { ...base, targetType: 'task' }).code, 'PANEL_READ_ONLY')
  assert.equal(resolve('control', 'propose', { ...base, targetType: 'object-summary' }).code, 'PANEL_READ_ONLY')
})

test('产品上游改变：提议可先行，确认写入必须重新核下游', () => {
  const base = {
    panelId: 'product-hub', targetType: 'field', actionId: 'product-hub:generate',
    revision: 2, expectedRevision: 2,
  }
  const propose = resolvePanelCapability({
    ...base, capability: 'propose', authorization: auth({ downstreamRecheckVerified: false }),
  }, { matrix })
  assert.equal(propose.allowed, true)

  const stale = resolvePanelCapability({
    ...base, capability: 'write', authorization: auth({ downstreamRecheckVerified: false }),
  }, { matrix })
  assert.equal(stale.allowed, false)
  assert.equal(stale.code, 'DOWNSTREAM_RECHECK_REQUIRED')

  const write = resolvePanelCapability({
    ...base, capability: 'write', authorization: auth({ downstreamRecheckVerified: true }),
  }, { matrix })
  assert.equal(write.allowed, true)
})

test('归档绝不随改稿自动发生：即使授权包含 archive 也须走单独流程', () => {
  for (const panel of registry.production) {
    const result = resolvePanelCapability({
      panelId: panel.id,
      capability: 'archive',
      targetType: targetFor(panel.id).targetType,
      actionId: actionFor(panel.id),
      revision: 1,
      expectedRevision: 1,
      authorization: auth({ capabilities: ['read', 'propose', 'write', 'archive'] }),
    }, { matrix })
    assert.equal(result.allowed, false, panel.id)
    assert.equal(result.code, 'ARCHIVE_SEPARATE_FLOW', panel.id)
    assert.equal(result.autoArchive, false)
    assert.equal(result.readBackRequired, false)
    assert.equal(result.confirmationRequired, false)
  }

  const written = resolvePanelCapability(allowedWrite('titles', 'write'), { matrix })
  assert.equal(written.allowed, true)
  assert.equal(written.autoArchive, false)
  assert.equal(written.readBackRequired, true)

  assert.equal(resolve('titles', 'archive', {
    targetType: 'candidate', authorization: auth({ capabilities: ['read'] }),
  }).code, 'AUTHORIZATION_DENIED')
  for (const group of PANEL_GROUPS) {
    assert.match(group.archive.reason ?? '', /单独核权.*预览.*确认.*回读/)
    assert.match(group.archive.reason ?? '', /不随改稿自动发生/)
  }
})

test('不得按组给整组写权限：管理组含 extension 的全部 10 页均只读', () => {
  const management = PANEL_GROUPS.find((group) => group.id === 'management')
  assert.ok(management)
  assert.equal(management.panelIds.length, 10)
  for (const id of management.panelIds) {
    const entry = matrix.byId.get(id)
    assert.ok(entry)
    assert.equal(entry.capabilities.propose.allowed, false)
    assert.equal(entry.capabilities.write.allowed, false)
    const result = resolvePanelCapability(request(id, 'write', {
      targetType: 'object-summary', revision: 1, expectedRevision: 1,
      ...(id === 'extension' ? { actionId: 'extension:generate' } : {}),
    }), { matrix })
    assert.equal(result.allowed, false, id)
    assert.equal(result.code, 'PANEL_READ_ONLY', id)
  }
  const extension = matrix.byId.get('extension')
  assert.ok(extension)
  const generate = extension.actions.find((action) => action.actionId === 'extension:generate')
  assert.ok(generate)
  assert.equal(generate.kind, 'skill-ai')
  assert.equal(generate.proposeAllowed, false)
  assert.equal(generate.writeAllowed, false)
})

test('不通过即抛错；可复用解析器；缺登记表默认拒绝', () => {
  const allowed = assertPanelCapability(allowedWrite('titles', 'write'), { matrix })
  assert.equal(allowed.allowed, true)

  assert.throws(
    () => assertPanelCapability(request('moments', 'propose', {
      targetType: 'candidate', actionId: 'moments:publish', revision: 1, expectedRevision: 1,
    }), { matrix }),
    (error: unknown) => {
      assert.ok(error instanceof PanelCapabilityError)
      assert.equal(error.code, 'ACTION_BLOCKED')
      assert.equal(error.resolution.allowed, false)
      return true
    },
  )

  const resolveFromRaw = panelCapabilityResolver(RAW)
  assert.equal(resolveFromRaw(request('titles', 'read', { targetType: 'candidate' })).allowed, true)
  assert.equal(resolveFromRaw(request('preview:control', 'read', { targetType: 'task' })).code, 'OFFLINE_PREVIEW_ONLY')

  const noRegistry = resolvePanelCapability(request('titles', 'read', { targetType: 'candidate' }))
  assert.equal(noRegistry.allowed, false)
  assert.equal(noRegistry.code, 'REGISTRY_REQUIRED')
  assert.throws(() => panelCapabilityResolver({ schemaVersion: 1, panels: [] }), /PANEL_REGISTRY_INVALID/)
})
