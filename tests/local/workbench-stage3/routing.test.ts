import test from 'node:test'
import assert from 'node:assert/strict'
import {
  STAGE3_PRESET_ENTRIES,
  STAGE3_TEAM_TEMPLATES,
  getStage3Template,
} from '../../../shared/stage3-contract.ts'
import {
  STAGE3_BINDING_STATUSES,
  STAGE3_PROFESSIONAL_PRESET_CATALOG,
  STAGE3_ROLE_PROFESSIONAL_MAPPINGS,
  STAGE3_ROUTING_STATE_VERSION,
  STAGE3_SKILL_ROUTING_CANDIDATES,
  bindStage3Role,
  checkStage3PacketFreshness,
  disableStage3Binding,
  emptyStage3RoutingState,
  findStage3BoundRoleByMemberId,
  getStage3AcceptedPresetIds,
  getStage3ProfessionalPresetDefinition,
  getStage3RoleProfessionalMapping,
  getStage3RoleProfessionalMappingByLegacyPresetId,
  inspectStage3LegacyAdoptionV1,
  inspectStage3LegacyPresetId,
  parseStage3RoutingStateJson,
  resolveStage3Bindings,
  resolveStage3RoleBinding,
  resolveStage3TaskOwner,
  serializeStage3RoutingState,
  setStage3Organization,
  stage3BoundRoleEntries,
  stage3RoleInstanceId,
  switchStage3Root,
  validateStage3ProfessionalMapping,
  validateStage3RoutingState,
  type Stage3BindingEvidence,
  type Stage3ObservedMember,
  type Stage3ResolveContext,
  type Stage3RoleBindingRecord,
  type Stage3RoleProfessionalMapping,
  type Stage3RoutingStateV1,
} from '../../../shared/stage3-routing.ts'

const NOW = '2026-12-20T00:00:00.000Z'
const NOW2 = '2026-12-20T00:01:00.000Z'
const ROOT = 'root-session-1'
const SPACE = 'space-a'
const ORG = 'org-1'
const TEMPLATE = 'brand-delivery'

function setupState(options: { spaceId?: string; root?: string; organizationId?: string; templateId?: string } = {}): Stage3RoutingStateV1 {
  const spaceId = options.spaceId ?? SPACE
  const root = options.root ?? ROOT
  const organizationId = options.organizationId ?? ORG
  const templateId = options.templateId ?? TEMPLATE
  let state = emptyStage3RoutingState({ spaceId })
  state = switchStage3Root(state, { rootSessionId: root, now: NOW })
  state = setStage3Organization(state, {
    organization: { organizationId, templateId, adopted: true },
    now: NOW,
  })
  return state
}

function evidenceFor(
  input: {
    kind?: 'dispatch-receipt' | 'authorization-binding'
    evidenceId?: string
    spaceId?: string
    rootSessionId?: string
    organizationId?: string
    templateId?: string
    roleId: string
    roleInstanceId: string
    memberId: string
    presetId: string
    dispatchId?: string
    approvedBy?: string
  },
): Stage3BindingEvidence {
  const kind = input.kind ?? 'dispatch-receipt'
  return {
    kind,
    evidenceId: input.evidenceId ?? `receipt-${input.roleId}-${input.memberId}`,
    issuedAt: NOW,
    spaceId: input.spaceId ?? SPACE,
    rootSessionId: input.rootSessionId ?? ROOT,
    organizationId: input.organizationId ?? ORG,
    templateId: input.templateId ?? TEMPLATE,
    roleId: input.roleId,
    roleInstanceId: input.roleInstanceId,
    memberId: input.memberId,
    presetId: input.presetId,
    ...(kind === 'dispatch-receipt'
      ? { dispatchId: input.dispatchId ?? `dispatch-${input.roleId}` }
      : { approvedBy: input.approvedBy ?? 'owner' }),
  }
}

function roleInstance(templateId: string, roleId: string, options: { spaceId?: string; organizationId?: string } = {}): {
  templateId: string
  roleId: string
  presetId: string
  preset: string
  roleInstanceId: string
} {
  const template = getStage3Template(templateId)
  assert.ok(template)
  const role = template.roles.find((candidate) => candidate.id === roleId)
  assert.ok(role)
  return {
    templateId,
    roleId,
    presetId: role.presetId,
    preset: role.presetId,
    roleInstanceId: stage3RoleInstanceId({
      spaceId: options.spaceId ?? SPACE,
      organizationId: options.organizationId ?? ORG,
      templateId,
      roleId,
    }),
  }
}

function boundState(
  roleId: string,
  memberId: string,
  options: { templateId?: string; presetId?: string; roleInstanceId?: string; state?: Stage3RoutingStateV1; evidence?: Partial<Stage3BindingEvidence> } = {},
): { state: Stage3RoutingStateV1; binding: Stage3RoleBindingRecord; roleInstanceId: string; presetId: string } {
  const templateId = options.templateId ?? TEMPLATE
  const base = roleInstance(templateId, roleId)
  const roleInstanceId = options.roleInstanceId ?? base.roleInstanceId
  const presetId = options.presetId ?? base.presetId
  const state = options.state ?? setupState({ templateId })
  const evidence = {
    ...evidenceFor({
      roleId,
      roleInstanceId,
      memberId,
      presetId,
      templateId,
    }),
    ...options.evidence,
  }
  const result = bindStage3Role({
    state,
    now: NOW,
    roleId,
    memberId,
    presetId,
    roleInstanceId,
    evidence,
  })
  assert.equal(result.ok, true, result.ok ? '' : `${result.code}: ${result.message}`)
  return { state: result.state, binding: result.binding, roleInstanceId, presetId }
}

function member(id: string, preset: string, extra: Partial<Stage3ObservedMember> = {}): Stage3ObservedMember {
  return {
    id,
    rootSessionId: ROOT,
    parentSessionId: ROOT,
    origin: 'subagent',
    mode: 'continuable',
    agentPreset: preset,
    visible: true,
    inTree: true,
    canContinue: true,
    ...extra,
  }
}

function context(
  members: readonly Stage3ObservedMember[],
  options: Partial<Stage3ResolveContext> = {},
): Stage3ResolveContext {
  return {
    spaceId: SPACE,
    rootSessionId: ROOT,
    rootGeneration: 1,
    organizationId: ORG,
    templateId: TEMPLATE,
    adopted: true,
    members,
    ...options,
  }
}

/* -------------------------------------------------------------------------- */
/* Professional mapping / delegation boundaries                               */
/* -------------------------------------------------------------------------- */

test('professional mapping covers all 29 legacy roles once, preserves old ids and keeps shared/delegated boundaries', () => {
  const validation = validateStage3ProfessionalMapping()
  assert.equal(validation.ok, true, JSON.stringify(validation.errors))
  assert.equal(validation.valid, true)
  assert.deepEqual(validation.errors, [])
  assert.equal(STAGE3_ROLE_PROFESSIONAL_MAPPINGS.length, 29)
  assert.equal(validation.legacyRoleCount, 29)
  assert.equal(validation.legacyPresetCount, 29)
  assert.equal(new Set(STAGE3_ROLE_PROFESSIONAL_MAPPINGS.map((row) => row.legacyPresetId)).size, 29)
  assert.deepEqual(
    STAGE3_ROLE_PROFESSIONAL_MAPPINGS.map((row) => row.legacyPresetId),
    STAGE3_PRESET_ENTRIES.map((entry) => entry.presetId),
  )
  assert.equal(new Set(STAGE3_ROLE_PROFESSIONAL_MAPPINGS.map((row) => `${row.templateId}:${row.roleId}`)).size, 29)

  // 11 active target presets if the migration completes: 3 shared + 6 dedicated + 2 held legacy.
  assert.deepEqual(validation.sharedTargetPresetIds, [
    'no996-pro-content-creation',
    'no996-pro-product-planning',
    'no996-pro-visual-design',
  ])
  assert.equal(validation.activeTargetPresetIds.length, 11)
  assert.equal(validation.targetPresetIds.length, 10)
  const decisions = { reuse: 0, dedicated: 0, hold: 0 }
  for (const row of STAGE3_ROLE_PROFESSIONAL_MAPPINGS) decisions[row.reuseDecision] += 1
  assert.deepEqual(decisions, { reuse: 21, dedicated: 6, hold: 2 })

  const content = STAGE3_ROLE_PROFESSIONAL_MAPPINGS.filter((row) => row.effectivePresetId === 'no996-pro-content-creation')
  const planning = STAGE3_ROLE_PROFESSIONAL_MAPPINGS.filter((row) => row.effectivePresetId === 'no996-pro-product-planning')
  const visual = STAGE3_ROLE_PROFESSIONAL_MAPPINGS.filter((row) => row.effectivePresetId === 'no996-pro-visual-design')
  assert.equal(content.length, 11)
  assert.equal(planning.length, 5)
  assert.equal(visual.length, 5)
  for (const row of [...content, ...planning, ...visual]) {
    assert.equal(row.reuseDecision, 'reuse')
    assert.equal(row.lead, false)
    assert.equal(row.reviewer, false)
    assert.equal(row.permissionProfile, 'member-no-delegation')
    assert.equal(row.legacyStatus, 'active-compat-alias')
    assert.equal(row.professionalPresetId, row.effectivePresetId)
  }

  for (const row of STAGE3_ROLE_PROFESSIONAL_MAPPINGS) {
    const definition = getStage3ProfessionalPresetDefinition(row.professionalPresetId)
    assert.ok(definition, `missing catalog definition for ${row.professionalPresetId}`)
    assert.equal(definition.capabilityFamily, row.capabilityFamily)
    assert.equal(definition.permissionProfile, row.permissionProfile)
    if (row.reuseDecision === 'hold') {
      assert.equal(row.effectivePresetId, row.legacyPresetId)
      assert.equal(definition.status, 'candidate-unverified')
      assert.equal(definition.sharing, 'pending')
    } else if (row.reuseDecision === 'dedicated') {
      assert.equal(row.professionalPresetId, row.legacyPresetId)
      assert.equal(definition.status, 'static-verified')
      assert.equal(definition.sharing, 'dedicated')
    }
  }

  // Every catalog entry exists for a documented reason; no orphan / duplicate id.
  assert.equal(new Set(STAGE3_PROFESSIONAL_PRESET_CATALOG.map((item) => item.id)).size, STAGE3_PROFESSIONAL_PRESET_CATALOG.length)
  assert.equal(STAGE3_PROFESSIONAL_PRESET_CATALOG.length, 10)
  for (const definition of STAGE3_PROFESSIONAL_PRESET_CATALOG) {
    assert.ok(definition.rationale.trim().length > 0)
    assert.ok(definition.requiredCapabilities.length > 0)
  }
})

test('delegation boundaries stay per-template and never union lead permissions', () => {
  const byLead = new Map(
    STAGE3_ROLE_PROFESSIONAL_MAPPINGS.filter((row) => row.lead).map((row) => [row.legacyPresetId, row]),
  )
  assert.deepEqual(byLead.get('no996-ecommerce-commander')?.allowedTargetPresetIds, [
    'no996-pro-product-planning',
    'no996-pro-visual-design',
    'no996-pro-content-creation',
  ])
  assert.deepEqual(byLead.get('no996-selfmedia-chief-editor')?.allowedTargetPresetIds, [
    'no996-pro-content-creation',
  ])
  assert.deepEqual(byLead.get('no996-audience-strategy-lead')?.allowedTargetPresetIds, [
    'no996-pro-product-planning',
  ])
  assert.deepEqual(byLead.get('no996-brand-commander')?.allowedTargetPresetIds, [
    'no996-pro-content-creation',
    'no996-pro-visual-design',
    'no996-brand-independent-reviewer',
  ])
  assert.deepEqual(byLead.get('no996-review-ops-lead')?.allowedTargetPresetIds, [
    'no996-review-data-analyst',
    'no996-review-user-feedback',
    'no996-pro-content-creation',
  ])
  for (const row of STAGE3_ROLE_PROFESSIONAL_MAPPINGS) {
    if (!row.lead) assert.deepEqual(row.allowedTargetPresetIds, [])
  }
  // Independent reviewer and author roles never share a preset.
  const reviewer = getStage3RoleProfessionalMapping('brand-delivery', 'independent-reviewer')
  assert.ok(reviewer)
  assert.equal(reviewer.professionalPresetId, 'no996-brand-independent-reviewer')
  assert.equal(reviewer.allowedTargetPresetIds.length, 0)
  assert.equal(
    STAGE3_ROLE_PROFESSIONAL_MAPPINGS.some(
      (row) => !row.reviewer && row.effectivePresetId === 'no996-brand-independent-reviewer',
    ),
    false,
  )

  // The validator rejects forged drifts: duplicate legacy, expanded delegation, shared reviewer, hold alias.
  const cloneRows = (): Stage3RoleProfessionalMapping[] =>
    STAGE3_ROLE_PROFESSIONAL_MAPPINGS.map((row) => ({ ...row, allowedTargetPresetIds: [...row.allowedTargetPresetIds] }))

  const expanded = cloneRows()
  const selfmedia = expanded.find((row) => row.legacyPresetId === 'no996-selfmedia-chief-editor')
  assert.ok(selfmedia)
  ;(selfmedia as { allowedTargetPresetIds: readonly string[] }).allowedTargetPresetIds = [
    ...selfmedia.allowedTargetPresetIds,
    'no996-pro-visual-design',
  ]
  const expandedResult = validateStage3ProfessionalMapping(expanded)
  assert.equal(expandedResult.ok, false)
  assert.ok(expandedResult.errors.some((error) => error.path.includes('no996-selfmedia-chief-editor')))

  const duplicate = cloneRows()
  duplicate[1] = { ...duplicate[1], legacyPresetId: duplicate[0].legacyPresetId }
  const duplicateResult = validateStage3ProfessionalMapping(duplicate)
  assert.equal(duplicateResult.ok, false)
  assert.ok(duplicateResult.errors.some((error) => error.message.includes('旧预设 ID 重复')))

  const sharedLead = cloneRows()
  const commander = sharedLead.find((row) => row.legacyPresetId === 'no996-brand-commander')
  assert.ok(commander)
  ;(sharedLead as Stage3RoleProfessionalMapping[])[sharedLead.indexOf(commander)] = {
    ...commander,
    reuseDecision: 'reuse',
    professionalPresetId: 'no996-pro-content-creation',
    effectivePresetId: 'no996-pro-content-creation',
  }
  assert.equal(validateStage3ProfessionalMapping(sharedLead).ok, false)

  const holdAlias = cloneRows()
  const analyst = holdAlias.find((row) => row.legacyPresetId === 'no996-review-data-analyst')
  assert.ok(analyst)
  ;(holdAlias as Stage3RoleProfessionalMapping[])[holdAlias.indexOf(analyst)] = {
    ...analyst,
    effectivePresetId: 'no996-pro-analysis',
  }
  assert.equal(validateStage3ProfessionalMapping(holdAlias).ok, false)

  const missing = cloneRows().slice(0, 28)
  assert.equal(validateStage3ProfessionalMapping(missing).ok, false)
})

test('legacy preset ids stay readable/accepted while hold roles never accept the unverified analysis preset', () => {
  for (const entry of STAGE3_PRESET_ENTRIES) {
    const mapping = getStage3RoleProfessionalMapping(entry.templateId, entry.roleId)
    assert.ok(mapping)
    assert.equal(mapping.legacyPresetId, entry.presetId)
    const accepted = getStage3AcceptedPresetIds(entry.templateId, entry.roleId)
    assert.ok(accepted.includes(entry.presetId), `${entry.presetId} must remain accepted`)
    if (mapping.reuseDecision === 'reuse') {
      assert.ok(accepted.includes(mapping.professionalPresetId))
      assert.equal(accepted.length, 2)
    } else {
      assert.deepEqual(accepted, [entry.presetId])
    }
  }
  assert.deepEqual(getStage3AcceptedPresetIds('brand-delivery', 'copywriter'), [
    'no996-brand-copywriter',
    'no996-pro-content-creation',
  ])
  assert.deepEqual(getStage3AcceptedPresetIds('content-review', 'data-analyst'), ['no996-review-data-analyst'])
  assert.equal(getStage3AcceptedPresetIds('brand-delivery', 'copywriter').includes('no996-brand-independent-reviewer'), false)

  const resolvedLegacy = inspectStage3LegacyPresetId('no996-brand-copywriter')
  assert.equal(resolvedLegacy.status, 'resolved')
  assert.equal(resolvedLegacy.reason, 'MAPPED')
  assert.equal(resolvedLegacy.mapping?.capabilityFamily, 'content-creation')
  assert.deepEqual(resolvedLegacy.acceptedPresetIds, ['no996-brand-copywriter', 'no996-pro-content-creation'])

  const missing = inspectStage3LegacyPresetId('no996-old-missing')
  assert.equal(missing.status, 'undecidable')
  assert.equal(missing.reason, 'UNKNOWN_LEGACY_PRESET_ID')
  assert.equal(missing.mapping, null)
  assert.deepEqual(missing.acceptedPresetIds, [])
  assert.equal(inspectStage3LegacyPresetId('').status, 'undecidable')
  assert.equal(getStage3RoleProfessionalMappingByLegacyPresetId('no996-old-missing'), undefined)

  // All 29 mappings still match the five fixed templates (7/4/5/7/6 roles).
  assert.deepEqual(
    STAGE3_TEAM_TEMPLATES.map((template) => STAGE3_ROLE_PROFESSIONAL_MAPPINGS.filter((row) => row.templateId === template.id).length),
    [7, 4, 5, 7, 6],
  )
})

test('titles and moments share one content preset but keep distinct business modes and honest missing skill state', () => {
  assert.equal(STAGE3_SKILL_ROUTING_CANDIDATES.length, 2)
  const [titles, moments] = STAGE3_SKILL_ROUTING_CANDIDATES
  assert.equal(titles.professionalPresetId, 'no996-pro-content-creation')
  assert.equal(moments.professionalPresetId, 'no996-pro-content-creation')
  assert.equal(titles.legacyPresetAlias, 'no996-brand-copywriter')
  assert.equal(moments.legacyPresetAlias, 'no996-brand-copywriter')
  assert.notEqual(titles.businessMode, moments.businessMode)
  assert.notEqual(titles.pageId, moments.pageId)
  for (const candidate of STAGE3_SKILL_ROUTING_CANDIDATES) {
    assert.equal(candidate.verifiedSkillId, null)
    assert.equal(candidate.status, 'missing-unverified')
    assert.ok(candidate.inputContract.length > 0)
    assert.ok(candidate.expectedOutput.length > 0)
    assert.ok(candidate.note.includes('未'))
  }
  assert.deepEqual(getStage3AcceptedPresetIds('brand-delivery', 'copywriter'), [
    'no996-brand-copywriter',
    'no996-pro-content-creation',
  ])
  // Page/business mode never creates a new employee preset.
  assert.equal(getStage3ProfessionalPresetDefinition('no996-pro-title-candidates'), undefined)
})

/* -------------------------------------------------------------------------- */
/* Identity, evidence and anti-guessing resolution                            */
/* -------------------------------------------------------------------------- */

test('role instances are stable and scoped by space, organization, template and role; workstation is only a seat', () => {
  const base = stage3RoleInstanceId({
    spaceId: SPACE,
    organizationId: ORG,
    templateId: TEMPLATE,
    roleId: 'copywriter',
  })
  assert.equal(
    base,
    stage3RoleInstanceId({ spaceId: SPACE, organizationId: ORG, templateId: TEMPLATE, roleId: 'copywriter' }),
  )
  assert.match(base, /^ri:/)
  const variants = [
    stage3RoleInstanceId({ spaceId: 'space-b', organizationId: ORG, templateId: TEMPLATE, roleId: 'copywriter' }),
    stage3RoleInstanceId({ spaceId: SPACE, organizationId: 'org-2', templateId: TEMPLATE, roleId: 'copywriter' }),
    stage3RoleInstanceId({ spaceId: SPACE, organizationId: ORG, templateId: TEMPLATE, roleId: 'detail-page' }),
  ]
  assert.equal(new Set([base, ...variants]).size, 4)
  assert.throws(() =>
    stage3RoleInstanceId({ spaceId: '', organizationId: ORG, templateId: TEMPLATE, roleId: 'copywriter' }),
  )
})

test('two members sharing one preset resolve only by explicit evidence and never by list order, display name or preset match', () => {
  const base = setupState()
  const copywriter = roleInstance(TEMPLATE, 'copywriter')
  const detailPage = roleInstance(TEMPLATE, 'detail-page')
  const contentPreset = 'no996-pro-content-creation'
  const memberOne = member('member-one', contentPreset, { name: 'detail-page', label: '详情页岗' })
  const memberTwo = member('member-two', contentPreset, { name: 'copywriter', label: '文案岗' })

  // No binding yet: even with two members of the same preset and swapped display names, nothing is guessed.
  const unbound = resolveStage3Bindings({ state: base, context: context([memberOne, memberTwo]) })
  for (const role of unbound.roles) {
    assert.equal(role.memberId, null)
    assert.equal(role.status, 'unbound')
    assert.equal(role.reason, 'NO_BINDING')
    assert.equal(role.evidenceId, null)
  }
  assert.deepEqual(unbound.boundMemberIds, [])
  assert.deepEqual(unbound.seatedWorkstations, [])
  assert.deepEqual(unbound.unboundObservedMemberIds, ['member-one', 'member-two'])
  assert.equal(unbound.allBound, false)

  // Explicit bindings: copywriter -> second member, detail-page -> first member.
  const copyBinding = bindStage3Role({
    state: base,
    now: NOW,
    roleId: 'copywriter',
    memberId: 'member-two',
    presetId: contentPreset,
    evidence: evidenceFor({
      roleId: 'copywriter',
      roleInstanceId: copywriter.roleInstanceId,
      memberId: 'member-two',
      presetId: contentPreset,
    }),
  })
  assert.equal(copyBinding.ok, true)
  const detailBinding = bindStage3Role({
    state: copyBinding.ok ? copyBinding.state : base,
    now: NOW,
    roleId: 'detail-page',
    memberId: 'member-one',
    presetId: contentPreset,
    evidence: evidenceFor({
      roleId: 'detail-page',
      roleInstanceId: detailPage.roleInstanceId,
      memberId: 'member-one',
      presetId: contentPreset,
    }),
  })
  assert.equal(detailBinding.ok, true)
  const state = detailBinding.ok ? detailBinding.state : base

  const forward = resolveStage3Bindings({ state, context: context([memberOne, memberTwo]) })
  const reversed = resolveStage3Bindings({ state, context: context([memberTwo, memberOne]) })
  for (const resolution of [forward, reversed]) {
    const byRole = new Map(resolution.roles.map((role) => [role.roleId, role]))
    assert.equal(byRole.get('copywriter')?.status, 'bound')
    assert.equal(byRole.get('copywriter')?.memberId, 'member-two')
    assert.equal(byRole.get('copywriter')?.workstation, 3)
    assert.equal(byRole.get('copywriter')?.evidenceKind, 'dispatch-receipt')
    assert.equal(byRole.get('copywriter')?.evidenceId, 'receipt-copywriter-member-two')
    assert.equal(byRole.get('detail-page')?.status, 'bound')
    assert.equal(byRole.get('detail-page')?.memberId, 'member-one')
    assert.equal(byRole.get('detail-page')?.workstation, 4)
    assert.equal(byRole.get('content-supervisor')?.status, 'unbound')
    assert.equal(byRole.get('content-supervisor')?.memberId, null)
    assert.deepEqual(resolution.boundMemberIds, ['member-two', 'member-one'])
    assert.deepEqual(resolution.seatedWorkstations, [3, 4])
    // Sparse seats: unbound roles remain absent, seat 6 stays empty for reviewer.
    assert.equal(resolution.seatedWorkstations.includes(6), false)
    assert.equal(resolution.summary.boundCount, 2)
    assert.equal(resolution.summary.unboundCount, 5)
    assert.equal(resolution.summary.failedCount, 0)
  }
  assert.deepEqual(
    stage3BoundRoleEntries(forward),
    [
      { memberId: 'member-two', roleInstanceId: copywriter.roleInstanceId, roleId: 'copywriter', workstation: 3, presetId: 'no996-brand-copywriter' },
      { memberId: 'member-one', roleInstanceId: detailPage.roleInstanceId, roleId: 'detail-page', workstation: 4, presetId: 'no996-brand-detail-page' },
    ],
  )
  assert.equal(findStage3BoundRoleByMemberId(forward, 'member-two')?.roleId, 'copywriter')
  assert.equal(findStage3BoundRoleByMemberId(forward, 'member-unknown'), null)

  // Single-role helper returns the same result without changing list-order behavior.
  const single = resolveStage3RoleBinding({
    state,
    context: context([memberTwo, memberOne]),
    roleId: 'copywriter',
  })
  assert.equal(single?.memberId, 'member-two')
  assert.equal(single?.status, 'bound')

  // Old legacy preset binding for copywriter still works and is preferred by explicit binding only.
  const legacyState = boundState('copywriter', 'member-two', {
    presetId: 'no996-brand-copywriter',
    state: base,
  }).state
  const legacyResolution = resolveStage3Bindings({
    state: legacyState,
    context: context([
      member('member-one', contentPreset),
      member('member-two', 'no996-brand-copywriter'),
      member('member-three', 'no996-brand-copywriter'),
    ]),
  })
  for (const resolutionRole of legacyResolution.roles) {
    if (resolutionRole.roleId === 'copywriter') {
      assert.equal(resolutionRole.memberId, 'member-two')
      assert.equal(resolutionRole.status, 'bound')
    } else {
      assert.equal(resolutionRole.memberId, null)
    }
  }
})

test('preview-only and completed/unfinished tasks never create or influence bindings', () => {
  const base = setupState()
  const observed = [
    member('member-one', 'no996-brand-copywriter', { name: '文案岗' }),
    member('member-two', 'no996-brand-copywriter', { name: '文案岗' }),
  ]
  // Organization is adopted in the state, but the caller is rendering preview only.
  const preview = resolveStage3Bindings({ state: base, context: context(observed, { adopted: false }) })
  for (const role of preview.roles) {
    assert.equal(role.status, 'unbound')
    assert.equal(role.reason, 'PREVIEW_ONLY')
    assert.equal(role.memberId, null)
  }
  assert.deepEqual(preview.boundMemberIds, [])
  assert.equal(preview.adopted, false)

  // Preview state (organization not adopted) also refuses to bind even with matching members.
  const previewState = setStage3Organization(base, {
    organization: { organizationId: ORG, templateId: TEMPLATE, adopted: false },
    now: NOW2,
  })
  const previewResult = resolveStage3Bindings({
    state: previewState,
    context: context(observed),
  })
  for (const role of previewResult.roles) {
    assert.equal(role.status, 'unbound')
    assert.equal(role.reason, 'ORGANIZATION_NOT_ADOPTED')
    assert.equal(role.memberId, null)
  }

  // A completed task owned by an unbound member must not bind any role.
  const tasks = [
    { id: 'task-1', ownerId: 'member-one', ownerName: '文案岗', subject: '文案岗', status: 'completed' },
    { id: 'task-2', ownerId: 'member-two', ownerName: 'copywriter', subject: 'copywriter', status: 'in_progress' },
  ]
  for (const task of tasks) {
    const owner = resolveStage3TaskOwner(preview, task)
    assert.equal(owner.status, 'unbound')
    assert.equal(owner.reason, 'TASK_OWNER_NOT_BOUND')
    assert.equal(owner.memberId, null)
  }
  const unbound = resolveStage3Bindings({ state: base, context: context(observed) })
  assert.equal(unbound.roles.every((role) => role.status === 'unbound' && role.memberId === null), true)
  assert.equal(resolveStage3TaskOwner(unbound, tasks[0]).status, 'unbound')
  assert.equal(resolveStage3TaskOwner(unbound, tasks[1]).status, 'unbound')
  // No-owner task is unbound too.
  assert.equal(resolveStage3TaskOwner(unbound, { ownerId: null, status: 'completed' }).status, 'unbound')
  assert.equal(resolveStage3TaskOwner(unbound, null).status, 'unbound')

  // Once explicitly bound, task ownership maps by ownerId only (never by task title/status/name).
  const bound = boundState('copywriter', 'member-two', { state: base }).state
  const resolution = resolveStage3Bindings({
    state: bound,
    context: context([observed[0], observed[1]]),
  })
  const owner = resolveStage3TaskOwner(resolution, tasks[1])
  assert.equal(owner.status, 'bound')
  assert.equal(owner.memberId, 'member-two')
  assert.equal(owner.roleInstanceId, roleInstance(TEMPLATE, 'copywriter').roleInstanceId)
  assert.equal(owner.roleId, 'copywriter')
  assert.equal(resolveStage3TaskOwner(resolution, tasks[0]).status, 'unbound')
  assert.equal(resolveStage3TaskOwner(resolution, { ownerId: 'member-one', status: 'completed' }).status, 'unbound')
})

test('bindings without trusted evidence are never written and forged no-evidence records resolve unbound', () => {
  const base = setupState()
  const copywriter = roleInstance(TEMPLATE, 'copywriter')

  for (const badEvidence of [undefined, null, {}, { kind: 'dispatch-receipt' }]) {
    const result = bindStage3Role({
      state: base,
      now: NOW,
      roleId: 'copywriter',
      memberId: 'member-one',
      presetId: 'no996-brand-copywriter',
      evidence: badEvidence,
    })
    assert.equal(result.ok, false)
    if (!result.ok) {
      assert.ok(['MISSING_EVIDENCE', 'INVALID_EVIDENCE'].includes(result.code), result.code)
    }
    assert.deepEqual(result.state.bindings, [])
    assert.deepEqual(result.state, base)
  }

  // Evidence identity mismatch and malformed evidence are refused.
  const mismatch = bindStage3Role({
    state: base,
    now: NOW,
    roleId: 'copywriter',
    memberId: 'member-one',
    presetId: 'no996-brand-copywriter',
    evidence: evidenceFor({
      roleId: 'copywriter',
      roleInstanceId: copywriter.roleInstanceId,
      memberId: 'member-two',
      presetId: 'no996-brand-copywriter',
    }),
  })
  assert.equal(mismatch.ok, false)
  if (!mismatch.ok) assert.equal(mismatch.code, 'EVIDENCE_MISMATCH')
  assert.deepEqual(mismatch.state.bindings, [])

  const missingDispatch = bindStage3Role({
    state: base,
    now: NOW,
    roleId: 'copywriter',
    memberId: 'member-one',
    presetId: 'no996-brand-copywriter',
    evidence: {
      ...evidenceFor({
        roleId: 'copywriter',
        roleInstanceId: copywriter.roleInstanceId,
        memberId: 'member-one',
        presetId: 'no996-brand-copywriter',
      }),
      dispatchId: undefined,
    },
  })
  assert.equal(missingDispatch.ok, false)
  if (!missingDispatch.ok) assert.equal(missingDispatch.code, 'INVALID_EVIDENCE')

  const missingApproval = bindStage3Role({
    state: base,
    now: NOW,
    roleId: 'copywriter',
    memberId: 'member-one',
    presetId: 'no996-brand-copywriter',
    evidence: {
      ...evidenceFor({
        kind: 'authorization-binding',
        roleId: 'copywriter',
        roleInstanceId: copywriter.roleInstanceId,
        memberId: 'member-one',
        presetId: 'no996-brand-copywriter',
      }),
      approvedBy: '',
    },
  })
  assert.equal(missingApproval.ok, false)

  // Explicit owner authorization with approvedBy is accepted.
  const authorized = bindStage3Role({
    state: base,
    now: NOW,
    roleId: 'copywriter',
    memberId: 'member-one',
    presetId: 'no996-brand-copywriter',
    evidence: evidenceFor({
      kind: 'authorization-binding',
      evidenceId: 'approval-1',
      roleId: 'copywriter',
      roleInstanceId: copywriter.roleInstanceId,
      memberId: 'member-one',
      presetId: 'no996-brand-copywriter',
    }),
  })
  assert.equal(authorized.ok, true)

  // A forged stored record without evidence resolves as unbound, not bound.
  const valid = boundState('copywriter', 'member-one', { state: base })
  const forged = structuredClone(valid.state) as unknown as {
    bindings: Array<Record<string, unknown>>
  }
  forged.bindings[0].evidence = null
  const forgedResolution = resolveStage3Bindings({
    state: forged as unknown as Stage3RoutingStateV1,
    context: context([member('member-one', 'no996-brand-copywriter')]),
  })
  const copy = forgedResolution.roles.find((role) => role.roleId === 'copywriter')
  assert.equal(copy?.status, 'unbound')
  assert.equal(copy?.reason, 'NO_EVIDENCE')
  assert.equal(copy?.memberId, null)
  assert.equal(copy?.evidenceId, null)

  // A stored record with field-mismatched evidence resolves invalid, never bound.
  const forgedMismatch = structuredClone(valid.state) as unknown as { bindings: Array<Record<string, unknown>> }
  const forgedEvidence = forgedMismatch.bindings[0].evidence as Record<string, unknown>
  forgedEvidence.memberId = 'member-other'
  const mismatchResolution = resolveStage3Bindings({
    state: forgedMismatch as unknown as Stage3RoutingStateV1,
    context: context([member('member-one', 'no996-brand-copywriter')]),
  })
  const mismatchCopy = mismatchResolution.roles.find((role) => role.roleId === 'copywriter')
  assert.equal(mismatchCopy?.status, 'invalid')
  assert.equal(mismatchCopy?.reason, 'EVIDENCE_MISMATCH')
  assert.equal(mismatchCopy?.memberId, null)
})

test('duplicate, ambiguous, reassigned and member-role-conflict bindings fail closed', () => {
  const base = setupState()
  const first = boundState('copywriter', 'member-one', { state: base })

  // Same role, different member, bind mode -> rejected, no state change.
  const duplicateAttempt = bindStage3Role({
    state: first.state,
    now: NOW2,
    roleId: 'copywriter',
    memberId: 'member-two',
    presetId: 'no996-brand-copywriter',
    evidence: evidenceFor({
      evidenceId: 'receipt-2',
      roleId: 'copywriter',
      roleInstanceId: first.roleInstanceId,
      memberId: 'member-two',
      presetId: 'no996-brand-copywriter',
    }),
  })
  assert.equal(duplicateAttempt.ok, false)
  if (!duplicateAttempt.ok) assert.equal(duplicateAttempt.code, 'ALREADY_BOUND')
  assert.equal(duplicateAttempt.state.bindings.length, 1)

  // Explicit reassignment supersedes the old binding and resolves to the new member.
  const reassigned = bindStage3Role({
    state: first.state,
    now: NOW2,
    mode: 'reassign',
    roleId: 'copywriter',
    memberId: 'member-two',
    presetId: 'no996-brand-copywriter',
    evidence: evidenceFor({
      evidenceId: 'receipt-reassign',
      roleId: 'copywriter',
      roleInstanceId: first.roleInstanceId,
      memberId: 'member-two',
      presetId: 'no996-brand-copywriter',
    }),
  })
  assert.equal(reassigned.ok, true)
  if (reassigned.ok) {
    assert.equal(reassigned.state.bindings.length, 2)
    assert.equal(reassigned.state.bindings[0].status, 'superseded')
    assert.equal(reassigned.state.bindings[1].status, 'active')
    assert.equal(reassigned.binding.supersedesBindingId, first.binding.bindingId)
    const resolution = resolveStage3Bindings({
      state: reassigned.state,
      context: context([
        member('member-one', 'no996-brand-copywriter'),
        member('member-two', 'no996-brand-copywriter'),
      ]),
    })
    assert.equal(resolution.roles.find((role) => role.roleId === 'copywriter')?.memberId, 'member-two')
  }

  // Same exact binding is idempotent.
  const idempotent = bindStage3Role({
    state: first.state,
    now: NOW2,
    roleId: 'copywriter',
    memberId: 'member-one',
    presetId: 'no996-brand-copywriter',
    evidence: first.binding.evidence,
  })
  assert.equal(idempotent.ok, true)
  if (idempotent.ok) {
    assert.equal(idempotent.changed, false)
    assert.equal(idempotent.state.bindings.length, 1)
  }

  // Same member bound to a second role is rejected.
  const secondRole = roleInstance(TEMPLATE, 'detail-page')
  const memberConflict = bindStage3Role({
    state: first.state,
    now: NOW2,
    roleId: 'detail-page',
    memberId: 'member-one',
    presetId: 'no996-brand-detail-page',
    evidence: evidenceFor({
      evidenceId: 'receipt-detail',
      roleId: 'detail-page',
      roleInstanceId: secondRole.roleInstanceId,
      memberId: 'member-one',
      presetId: 'no996-brand-detail-page',
    }),
  })
  assert.equal(memberConflict.ok, false)
  if (!memberConflict.ok) assert.equal(memberConflict.code, 'MEMBER_ROLE_CONFLICT')
  assert.equal(memberConflict.state.bindings.length, 1)

  // Forged duplicate active records for one role: different members -> ambiguous; same member -> duplicate.
  const observed = [
    member('member-one', 'no996-brand-copywriter'),
    member('member-two', 'no996-brand-copywriter'),
  ]
  const baseRecord = first.binding
  const cloneWith = (memberId: string, bindingId: string): Stage3RoleBindingRecord => ({
    ...baseRecord,
    bindingId,
    memberId,
    evidence: {
      ...baseRecord.evidence,
      evidenceId: `forged-${bindingId}`,
      memberId,
    },
  })
  const ambiguousState: Stage3RoutingStateV1 = {
    ...first.state,
    bindings: [baseRecord, cloneWith('member-two', 's3b_forged_two')],
  }
  const ambiguous = resolveStage3Bindings({
    state: ambiguousState,
    context: context(observed),
  })
  const ambiguousCopy = ambiguous.roles.find((role) => role.roleId === 'copywriter')
  assert.equal(ambiguousCopy?.status, 'ambiguous')
  assert.equal(ambiguousCopy?.reason, 'MULTIPLE_ROLE_MEMBERS')
  assert.equal(ambiguousCopy?.memberId, null)

  const duplicateState: Stage3RoutingStateV1 = {
    ...first.state,
    bindings: [
      baseRecord,
      cloneWith('member-one', 's3b_forged_dup'),
    ],
  }
  const duplicateRes = resolveStage3Bindings({
    state: duplicateState,
    context: context(observed),
  })
  const duplicateCopy = duplicateRes.roles.find((role) => role.roleId === 'copywriter')
  assert.equal(duplicateCopy?.status, 'duplicate')
  assert.equal(duplicateCopy?.reason, 'DUPLICATE_BINDING')
  assert.equal(duplicateCopy?.memberId, null)

  // Forged records binding the same member to two roles -> both conflict.
  const detailBound = boundState('detail-page', 'member-two', { state: first.state })
  const sharedMemberRecord: Stage3RoleBindingRecord = {
    ...detailBound.binding,
    memberId: 'member-one',
    evidence: {
      ...detailBound.binding.evidence,
      evidenceId: 'forged-shared-member',
      memberId: 'member-one',
    },
  }
  const crossRoleState: Stage3RoutingStateV1 = {
    ...detailBound.state,
    bindings: [baseRecord, sharedMemberRecord],
  }
  const crossRole = resolveStage3Bindings({
    state: crossRoleState,
    context: context([
      member('member-one', 'no996-brand-copywriter'),
      member('member-one', 'no996-brand-copywriter'),
      member('member-two', 'no996-brand-detail-page'),
    ]),
  })
  for (const role of crossRole.roles.filter((candidate) => ['copywriter', 'detail-page'].includes(candidate.roleId))) {
    assert.equal(role.status, 'conflict')
    assert.equal(role.reason, 'MEMBER_ROLE_CONFLICT')
    assert.equal(role.memberId, null)
  }

  // Forged duplicate observed projection entry also fails closed.
  const duplicateObserved = resolveStage3Bindings({
    state: first.state,
    context: context([
      member('member-one', 'no996-brand-copywriter'),
      member('member-one', 'no996-brand-copywriter'),
    ]),
  })
  const dupObservedCopy = duplicateObserved.roles.find((role) => role.roleId === 'copywriter')
  assert.equal(dupObservedCopy?.status, 'ambiguous')
  assert.equal(dupObservedCopy?.reason, 'DUPLICATE_OBSERVED_MEMBER')
  assert.equal(dupObservedCopy?.memberId, null)
})

test('space, root, organization and generation isolation plus late packets fail closed', () => {
  const first = boundState('copywriter', 'member-one')
  const observed = [member('member-one', 'no996-brand-copywriter')]

  // Cross-space context against space-a state -> global scope mismatch.
  const crossSpace = resolveStage3Bindings({
    state: first.state,
    context: context(observed, { spaceId: 'space-b' }),
  })
  assert.equal(crossSpace.roles.every((role) => role.status === 'scope-mismatch' && role.reason === 'SPACE_MISMATCH' && role.memberId === null), true)

  // State space-a but a forged binding belonging to space-b for the same template/role.
  const foreignInstance = roleInstance(TEMPLATE, 'copywriter', { spaceId: 'space-b' })
  const foreignSpanRecord: Stage3RoleBindingRecord = {
    ...first.binding,
    bindingId: 's3b_foreign_space',
    spaceId: 'space-b',
    roleInstanceId: foreignInstance.roleInstanceId,
    evidence: {
      ...first.binding.evidence,
      spaceId: 'space-b',
      roleInstanceId: foreignInstance.roleInstanceId,
    },
  }
  const foreignState: Stage3RoutingStateV1 = {
    ...setupState(),
    bindings: [foreignSpanRecord],
  }
  const foreignResolution = resolveStage3Bindings({
    state: foreignState,
    context: context(observed),
  })
  const foreignCopy = foreignResolution.roles.find((role) => role.roleId === 'copywriter')
  assert.equal(foreignCopy?.status, 'scope-mismatch')
  assert.equal(foreignCopy?.reason, 'SPACE_MISMATCH')
  assert.equal(foreignCopy?.memberId, null)

  // Cross-organization binding (role instance belongs to org-2) is not used by org-1.
  const foreignOrgInstance = roleInstance(TEMPLATE, 'copywriter', { organizationId: 'org-2' })
  const foreignOrgRecord: Stage3RoleBindingRecord = {
    ...first.binding,
    bindingId: 's3b_foreign_org',
    rootSessionId: ROOT,
    organizationId: 'org-2',
    roleInstanceId: foreignOrgInstance.roleInstanceId,
    evidence: {
      ...first.binding.evidence,
      organizationId: 'org-2',
      roleInstanceId: foreignOrgInstance.roleInstanceId,
    },
  }
  const foreignOrgState: Stage3RoutingStateV1 = {
    ...setupState(),
    bindings: [foreignOrgRecord],
  }
  const foreignOrgRes = resolveStage3Bindings({ state: foreignOrgState, context: context(observed) })
  const foreignOrgCopy = foreignOrgRes.roles.find((role) => role.roleId === 'copywriter')
  assert.equal(foreignOrgCopy?.status, 'scope-mismatch')
  assert.equal(foreignOrgCopy?.reason, 'ORGANIZATION_MISMATCH')
  assert.equal(foreignOrgCopy?.memberId, null)

  // State organization mismatch (context asks org-2) -> org mismatch.
  const wrongOrg = resolveStage3Bindings({
    state: first.state,
    context: context(observed, { organizationId: 'org-2', templateId: TEMPLATE }),
  })
  assert.equal(wrongOrg.roles.every((role) => role.status === 'scope-mismatch' && role.reason === 'ORGANIZATION_MISMATCH'), true)

  // Root switch increments generation; old bindings are no longer valid under the new root.
  const switched = switchStage3Root(first.state, { rootSessionId: 'root-session-2', now: NOW2 })
  assert.equal(switched.rootGeneration, 2)
  assert.equal(switched.currentRootSessionId, 'root-session-2')
  const newRootContext = context(observed, {
    rootSessionId: 'root-session-2',
    rootGeneration: 2,
  })
  const afterSwitch = resolveStage3Bindings({ state: switched, context: newRootContext })
  const afterSwitchCopy = afterSwitch.roles.find((role) => role.roleId === 'copywriter')
  assert.equal(afterSwitchCopy?.status, 'scope-mismatch')
  assert.equal(afterSwitchCopy?.reason, 'ROOT_MISMATCH')
  assert.equal(afterSwitchCopy?.memberId, null)

  // Context root/generation not matching state -> stale.
  const staleContext = resolveStage3Bindings({
    state: first.state,
    context: context(observed, { rootSessionId: 'root-session-2', rootGeneration: 2 }),
  })
  assert.equal(staleContext.roles.every((role) => role.status === 'stale' && role.reason === 'ROOT_CHANGED' && role.memberId === null), true)
  const staleGeneration = resolveStage3Bindings({
    state: first.state,
    context: context(observed, { rootGeneration: 2 }),
  })
  assert.equal(staleGeneration.roles.every((role) => role.status === 'stale' && role.reason === 'GENERATION_STALE'), true)

  // Forged old-generation binding record in current root.
  const oldGenerationRecord: Stage3RoleBindingRecord = {
    ...first.binding,
    rootGeneration: 0,
  }
  const oldGenerationState: Stage3RoutingStateV1 = { ...first.state, bindings: [oldGenerationRecord] }
  const oldGenerationRes = resolveStage3Bindings({ state: oldGenerationState, context: context(observed) })
  const oldGenerationCopy = oldGenerationRes.roles.find((role) => role.roleId === 'copywriter')
  assert.equal(oldGenerationCopy?.status, 'stale')
  assert.equal(oldGenerationCopy?.reason, 'GENERATION_STALE')
  assert.equal(oldGenerationCopy?.memberId, null)

  // Late packet from the old root or old generation is rejected before touching bindings.
  const packetCheck = checkStage3PacketFreshness(
    { rootSessionId: ROOT, rootGeneration: 1 },
    { rootSessionId: 'root-old', rootGeneration: 1 },
  )
  assert.equal(packetCheck.ok, false)
  assert.equal(packetCheck.reason, 'ROOT_CHANGED')
  assert.equal(checkStage3PacketFreshness({ rootSessionId: ROOT, rootGeneration: 1 }, { rootSessionId: ROOT, rootGeneration: 1 }).ok, true)
  assert.equal(checkStage3PacketFreshness({ rootSessionId: ROOT, rootGeneration: 1 }, null).ok, true)

  const latePacket = resolveStage3Bindings({
    state: first.state,
    context: context(observed, { packet: { rootSessionId: 'root-old', rootGeneration: 1 } }),
  })
  assert.equal(latePacket.roles.every((role) => role.status === 'stale' && role.reason === 'ROOT_CHANGED' && role.memberId === null), true)
  const lateGenerationPacket = resolveStage3Bindings({
    state: first.state,
    context: context(observed, { packet: { rootSessionId: ROOT, rootGeneration: 0 } }),
  })
  assert.equal(lateGenerationPacket.roles.every((role) => role.status === 'stale' && role.reason === 'GENERATION_STALE' && role.memberId === null), true)
})

test('disabled, revoked, stale or no-longer-continuable members never receive directed routing', () => {
  const first = boundState('copywriter', 'member-one')
  const baseObserved = member('member-one', 'no996-brand-copywriter')

  const disableResult = disableStage3Binding({
    state: first.state,
    now: NOW2,
    roleInstanceId: first.roleInstanceId,
    action: 'disable',
  })
  assert.equal(disableResult.ok, true)
  if (disableResult.ok) {
    assert.equal(disableResult.state.bindings[0].status, 'disabled')
    assert.equal(disableResult.bindings[0].status, 'disabled')
    const resolution = resolveStage3Bindings({
      state: disableResult.state,
      context: context([baseObserved]),
    })
    const copy = resolution.roles.find((role) => role.roleId === 'copywriter')
    assert.equal(copy?.status, 'disabled')
    assert.equal(copy?.reason, 'BINDING_DISABLED')
    assert.equal(copy?.memberId, null)
    // Re-enabling requires a fresh explicit binding with evidence.
    const rebind = bindStage3Role({
      state: disableResult.state,
      now: NOW2,
      roleId: 'copywriter',
      memberId: 'member-one',
      presetId: 'no996-brand-copywriter',
      evidence: evidenceFor({
        evidenceId: 'receipt-rebind',
        roleId: 'copywriter',
        roleInstanceId: first.roleInstanceId,
        memberId: 'member-one',
        presetId: 'no996-brand-copywriter',
      }),
    })
    assert.equal(rebind.ok, true)
    if (rebind.ok) {
      const reResolution = resolveStage3Bindings({
        state: rebind.state,
        context: context([baseObserved]),
      })
      assert.equal(reResolution.roles.find((role) => role.roleId === 'copywriter')?.memberId, 'member-one')
    }
  }

  const revokeResult = disableStage3Binding({
    state: first.state,
    now: NOW2,
    bindingId: first.binding.bindingId,
    action: 'revoke',
  })
  assert.equal(revokeResult.ok, true)
  if (revokeResult.ok) {
    const resolution = resolveStage3Bindings({ state: revokeResult.state, context: context([baseObserved]) })
    const copy = resolution.roles.find((role) => role.roleId === 'copywriter')
    assert.equal(copy?.status, 'disabled')
    assert.equal(copy?.reason, 'BINDING_REVOKED')
    assert.equal(copy?.memberId, null)
  }

  const missingBinding = disableStage3Binding({ state: first.state, now: NOW2, bindingId: 'nope' })
  assert.equal(missingBinding.ok, false)
  if (!missingBinding.ok) assert.equal(missingBinding.code, 'BINDING_NOT_FOUND')
  const wrongSpace = disableStage3Binding({
    state: first.state,
    now: NOW2,
    bindingId: first.binding.bindingId,
    spaceId: 'space-b',
  })
  assert.equal(wrongSpace.ok, false)
  if (!wrongSpace.ok) assert.equal(wrongSpace.code, 'SPACE_MISMATCH')

  const memberFailures: Array<[string, Partial<Stage3ObservedMember>, string, string]> = [
    ['disabled member', { disabled: true }, 'disabled', 'MEMBER_DISABLED'],
    ['ended session', { sessionEnded: true }, 'disabled', 'SESSION_ENDED'],
    ['not continuable', { canContinue: false }, 'disabled', 'SESSION_NOT_CONTINUABLE'],
    ['one-shot mode', { mode: 'one-shot' }, 'disabled', 'SESSION_NOT_CONTINUABLE'],
    ['closed status', { status: 'closed' }, 'disabled', 'SESSION_ENDED'],
    ['invisible member', { visible: false }, 'missing-member', 'MEMBER_NOT_VISIBLE'],
    ['out of tree', { parentSessionId: 'root-other' }, 'scope-mismatch', 'MEMBER_NOT_IN_TREE'],
    ['other root', { rootSessionId: 'root-other' }, 'scope-mismatch', 'MEMBER_NOT_IN_TREE'],
    ['unverified preset', { agentPreset: undefined }, 'conflict', 'PRESET_UNVERIFIED'],
    ['not allowed preset', { agentPreset: 'no996-pro-visual-design' }, 'conflict', 'PRESET_NOT_ALLOWED'],
    ['preset mismatch', { agentPreset: 'no996-pro-content-creation' }, 'conflict', 'PRESET_MISMATCH'],
    ['role conflict', { roleId: 'detail-page' }, 'conflict', 'ROLE_CONFLICT'],
  ]
  for (const [label, extra, expectedStatus, expectedReason] of memberFailures) {
    const observed = [member('member-one', 'no996-brand-copywriter', extra)]
    const resolution = resolveStage3Bindings({ state: first.state, context: context(observed) })
    const copy = resolution.roles.find((role) => role.roleId === 'copywriter')
    assert.equal(copy?.status, expectedStatus, label)
    assert.equal(copy?.reason, expectedReason, label)
    assert.equal(copy?.memberId, null, label)
  }

  // Missing member in the official projection.
  const missingMember = resolveStage3Bindings({
    state: first.state,
    context: context([member('member-two', 'no996-brand-copywriter')]),
  })
  const missingRole = missingMember.roles.find((role) => role.roleId === 'copywriter')
  assert.equal(missingRole?.status, 'missing-member')
  assert.equal(missingRole?.reason, 'MEMBER_NOT_VISIBLE')
  assert.equal(missingRole?.memberId, null)
})

test('root lead binds the root itself, non-leads cannot bind root, and workstation conflicts fail closed', () => {
  const base = setupState()
  const roleInstanceIdForLead = stage3RoleInstanceId({
    spaceId: SPACE,
    organizationId: ORG,
    templateId: TEMPLATE,
    roleId: 'commander',
  })
  const leadEvidence = evidenceFor({
    roleId: 'commander',
    roleInstanceId: roleInstanceIdForLead,
    memberId: ROOT,
    presetId: 'no996-brand-commander',
  })
  const leadBind = bindStage3Role({
    state: base,
    now: NOW,
    roleId: 'commander',
    memberId: ROOT,
    presetId: 'no996-brand-commander',
    evidence: leadEvidence,
  })
  assert.equal(leadBind.ok, true)
  const childAsLead = bindStage3Role({
    state: base,
    now: NOW,
    roleId: 'commander',
    memberId: 'child-1',
    presetId: 'no996-brand-commander',
    evidence: evidenceFor({
      roleId: 'commander',
      roleInstanceId: roleInstanceIdForLead,
      memberId: 'child-1',
      presetId: 'no996-brand-commander',
    }),
  })
  assert.equal(childAsLead.ok, false)
  if (!childAsLead.ok) assert.equal(childAsLead.code, 'LEAD_MUST_BIND_ROOT')

  const rootAsMember = bindStage3Role({
    state: base,
    now: NOW,
    roleId: 'copywriter',
    memberId: ROOT,
    presetId: 'no996-brand-copywriter',
    evidence: evidenceFor({
      roleId: 'copywriter',
      roleInstanceId: roleInstance(TEMPLATE, 'copywriter').roleInstanceId,
      memberId: ROOT,
      presetId: 'no996-brand-copywriter',
    }),
  })
  assert.equal(rootAsMember.ok, false)
  if (!rootAsMember.ok) assert.equal(rootAsMember.code, 'MEMBER_MUST_BE_CHILD')

  const leadState = leadBind.ok ? leadBind.state : base
  const rootObserved: Stage3ObservedMember = {
    id: ROOT,
    rootSessionId: ROOT,
    mode: 'root',
    agentPreset: 'no996-brand-commander',
    visible: true,
    inTree: true,
    canContinue: true,
  }
  const resolved = resolveStage3Bindings({
    state: leadState,
    context: context([rootObserved, member('member-one', 'no996-brand-copywriter')]),
  })
  const commander = resolved.roles.find((role) => role.roleId === 'commander')
  assert.equal(commander?.status, 'bound')
  assert.equal(commander?.memberId, ROOT)
  assert.equal(commander?.workstation, 0)
  // Children without bindings are not forced into commander or any other role.
  assert.equal(resolved.roles.filter((role) => role.roleId !== 'commander').every((role) => role.memberId === null), true)
  assert.deepEqual(resolved.seatedWorkstations, [0])
  assert.deepEqual(resolved.unboundObservedMemberIds, ['member-one'])

  // Forged lead binding to a child session fails closed at resolution.
  const forgedLeadState: Stage3RoutingStateV1 = {
    ...leadState,
    bindings: [
      {
        ...leadBind.ok ? leadBind.binding : (undefined as unknown as Stage3RoleBindingRecord),
        memberId: 'child-1',
        evidence: {
          ...leadEvidence,
          memberId: 'child-1',
        },
      },
    ],
  }
  const forgedLead = resolveStage3Bindings({
    state: forgedLeadState,
    context: context([member('child-1', 'no996-brand-commander')]),
  })
  const forgedCommander = forgedLead.roles.find((role) => role.roleId === 'commander')
  assert.equal(forgedCommander?.status, 'conflict')
  assert.equal(forgedCommander?.reason, 'LEAD_MUST_BIND_ROOT')
  assert.equal(forgedCommander?.memberId, null)

  // Workstation conflicts across bound role instances.
  const copyBind = boundState('copywriter', 'member-one', { state: base })
  const conflictBind = bindStage3Role({
    state: copyBind.state,
    now: NOW2,
    roleId: 'detail-page',
    memberId: 'member-two',
    presetId: 'no996-brand-detail-page',
    workstation: 3,
    evidence: evidenceFor({
      roleId: 'detail-page',
      roleInstanceId: roleInstance(TEMPLATE, 'detail-page').roleInstanceId,
      memberId: 'member-two',
      presetId: 'no996-brand-detail-page',
    }),
  })
  assert.equal(conflictBind.ok, false)
  if (!conflictBind.ok) assert.equal(conflictBind.code, 'WORKSTATION_CONFLICT')

  // Custom instances sharing a workstation via forged state resolve as conflict.
  const customState: Stage3RoutingStateV1 = structuredClone(copyBind.state) as unknown as Stage3RoutingStateV1
  const detailInstance = roleInstance(TEMPLATE, 'detail-page')
  const forgedSeat: Stage3RoleBindingRecord = {
    ...copyBind.binding,
    bindingId: 's3b_seat_conflict',
    roleId: 'detail-page',
    roleInstanceId: detailInstance.roleInstanceId,
    memberId: 'member-two',
    presetId: 'no996-brand-detail-page',
    workstation: 3,
    evidence: {
      ...copyBind.binding.evidence,
      evidenceId: 'forged-seat',
      roleId: 'detail-page',
      roleInstanceId: detailInstance.roleInstanceId,
      memberId: 'member-two',
      presetId: 'no996-brand-detail-page',
    },
  }
  const seatConflictState: Stage3RoutingStateV1 = {
    ...customState,
    bindings: [copyBind.binding, forgedSeat],
  }
  const seatConflict = resolveStage3Bindings({
    state: seatConflictState,
    context: context([
      member('member-one', 'no996-brand-copywriter'),
      member('member-two', 'no996-brand-detail-page'),
    ]),
    instances: [{ roleId: 'copywriter' }, { roleId: 'detail-page', workstation: 3 }],
  })
  for (const role of seatConflict.roles.filter((candidate) => ['copywriter', 'detail-page'].includes(candidate.roleId))) {
    assert.equal(role.status, 'conflict')
    assert.equal(role.reason, 'WORKSTATION_CONFLICT')
    assert.equal(role.memberId, null)
  }
})

/* -------------------------------------------------------------------------- */
/* Persistence / validation / legacy read-only compatibility                  */
/* -------------------------------------------------------------------------- */

test('routing state validation, serialization and restart round-trip preserve bindings; corruption fails closed', () => {
  const first = boundState('copywriter', 'member-one')
  const validation = validateStage3RoutingState(first.state)
  assert.equal(validation.ok, true)
  assert.equal(validation.valid, true)
  assert.equal(first.state.version, STAGE3_ROUTING_STATE_VERSION)

  const serialized = serializeStage3RoutingState(first.state)
  assert.ok(serialized.endsWith('\n'))
  assert.equal(serialized.includes('\r\n'), false)
  assert.deepEqual(JSON.parse(serialized), first.state)
  const parsed = parseStage3RoutingStateJson(serialized)
  assert.equal(parsed.ok, true)
  if (parsed.ok) {
    // Restart: same persisted state still resolves the explicit binding.
    const resolution = resolveStage3Bindings({
      state: parsed.state,
      context: context([member('member-one', 'no996-brand-copywriter')]),
    })
    assert.equal(resolution.roles.find((role) => role.roleId === 'copywriter')?.memberId, 'member-one')
    assert.deepEqual(parsed.state, first.state)
  }

  for (const raw of ['not json', 'null', '[]', '{}']) {
    const result = parseStage3RoutingStateJson(raw)
    assert.equal(result.ok, false)
    if (!result.ok) assert.ok(['INVALID_JSON', 'INVALID_STATE'].includes(result.code))
  }
  const wrongVersion = JSON.parse(serialized) as Record<string, unknown>
  wrongVersion.version = 2
  const wrongVersionResult = parseStage3RoutingStateJson(JSON.stringify(wrongVersion))
  assert.equal(wrongVersionResult.ok, false)
  const unknownField = JSON.parse(serialized) as Record<string, unknown>
  unknownField.extra = true
  assert.equal(parseStage3RoutingStateJson(JSON.stringify(unknownField)).ok, false)
  const badEvidence = JSON.parse(serialized) as { bindings: Array<Record<string, unknown>> }
  ;(badEvidence.bindings[0].evidence as Record<string, unknown>).memberId = 'other'
  assert.equal(parseStage3RoutingStateJson(JSON.stringify(badEvidence)).ok, false)

  // Duplicate binding ids are rejected as invalid state.
  const duplicateId = structuredClone(first.state) as unknown as { bindings: Stage3RoleBindingRecord[] }
  const extraBinding = structuredClone(duplicateId.bindings[0])
  extraBinding.memberId = 'member-two'
  ;(extraBinding.evidence as { memberId: string; evidenceId: string }).memberId = 'member-two'
  ;(extraBinding.evidence as { evidenceId: string }).evidenceId = 'receipt-two'
  duplicateId.bindings.push(extraBinding)
  const duplicateValidation = validateStage3RoutingState(duplicateId)
  assert.equal(duplicateValidation.ok, false)
  assert.ok(duplicateValidation.errors.some((error) => error.message.includes('bindingId 重复')))

  assert.equal(STAGE3_BINDING_STATUSES.length >= 8, true)
})

test('legacy v1 adoption state inspection is read-only and reports undecidable/unknown ids honestly', () => {
  const legacyRaw = JSON.stringify({
    version: 1,
    adoptedTemplateId: 'brand-delivery',
    updatedAt: NOW,
  })
  const before = legacyRaw
  const inspection = inspectStage3LegacyAdoptionV1(legacyRaw)
  assert.equal(inspection.readOnly, true)
  assert.equal(inspection.status, 'resolved')
  assert.equal(inspection.reason, 'MAPPED')
  assert.equal(inspection.version, 1)
  assert.equal(inspection.templateId, 'brand-delivery')
  assert.equal(inspection.presetIds.length, 7)
  assert.equal(inspection.mappings.length, 7)
  assert.deepEqual(inspection.unmappedLegacyPresetIds, [])
  assert.deepEqual(inspection.unmappedRoleIds, [])
  assert.equal(inspection.state?.adoptedTemplateId, 'brand-delivery')
  assert.equal(legacyRaw, before, 'inspection must not mutate input')
  assert.ok(inspection.mappings.some((row) => row.legacyPresetId === 'no996-brand-copywriter'))
  assert.ok(inspection.mappings.every((row) => row.legacyPresetId && row.professionalPresetId && row.reason))

  const empty = inspectStage3LegacyAdoptionV1({ version: 1, adoptedTemplateId: null, updatedAt: null })
  assert.equal(empty.status, 'resolved')
  assert.equal(empty.reason, 'NO_ADOPTED_TEMPLATE')
  assert.equal(empty.state?.adoptedTemplateId, null)
  assert.deepEqual(empty.mappings, [])

  const unknownTemplate = inspectStage3LegacyAdoptionV1({
    version: 1,
    adoptedTemplateId: 'removed-old-template',
    updatedAt: NOW,
  })
  assert.equal(unknownTemplate.status, 'undecidable')
  assert.equal(unknownTemplate.reason, 'UNKNOWN_TEMPLATE')
  assert.equal(unknownTemplate.templateId, 'removed-old-template')
  assert.deepEqual(unknownTemplate.presetIds, [])

  assert.equal(inspectStage3LegacyAdoptionV1('{bad json').status, 'invalid')
  assert.equal(inspectStage3LegacyAdoptionV1({ version: 2, adoptedTemplateId: null, updatedAt: null }).status, 'invalid')
  assert.equal(inspectStage3LegacyAdoptionV1(null).status, 'invalid')

  // Each template maps completely in legacy read-only inspection.
  for (const template of STAGE3_TEAM_TEMPLATES) {
    const result = inspectStage3LegacyAdoptionV1({
      version: 1,
      adoptedTemplateId: template.id,
      updatedAt: null,
    })
    assert.equal(result.status, 'resolved', template.id)
    assert.equal(result.presetIds.length, template.roles.length)
    assert.equal(result.mappings.length, template.roles.length)
    assert.equal(
      result.presetIds.every((presetId) => Boolean(getStage3RoleProfessionalMappingByLegacyPresetId(presetId))),
      true,
    )
  }
})
