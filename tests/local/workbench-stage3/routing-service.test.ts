import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  createStage3Service,
  handleStage3Route,
  STAGE3_API,
  type Stage3Service,
} from '../../../server/business/stage3.ts'
import {
  STAGE3_ROUTING_STATE_VERSION,
  inspectStage3LegacyAdoptionV1,
  stage3RoleInstanceId,
} from '../../../shared/stage3-routing.ts'

const NOW = 1_797_000_000_000
const NOW_ISO = new Date(NOW).toISOString()
const SPACE = 'space-a'
const ROOT = 'root-session-1'
const ORG = 'org-1'

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), 'no996-stage3-routing-'))
  try {
    await run(root)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

function newService(root: string, overrides: { now?: number; spaceId?: string } = {}): Stage3Service {
  return createStage3Service({
    rootDir: root,
    spaceId: overrides.spaceId ?? SPACE,
    now: () => overrides.now ?? NOW,
  })
}

function evidence(input: {
  roleId: string
  roleInstanceId: string
  memberId: string
  presetId: string
  evidenceId?: string
}) {
  return {
    kind: 'dispatch-receipt',
    evidenceId: input.evidenceId ?? `receipt-${input.roleId}-${input.memberId}`,
    issuedAt: NOW_ISO,
    spaceId: SPACE,
    rootSessionId: ROOT,
    organizationId: ORG,
    templateId: 'brand-delivery',
    roleId: input.roleId,
    roleInstanceId: input.roleInstanceId,
    memberId: input.memberId,
    presetId: input.presetId,
    dispatchId: `dispatch-${input.roleId}`,
  }
}

function member(id: string, preset: string, extra: Record<string, unknown> = {}) {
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

function resolveContext(extra: Record<string, unknown> = {}) {
  return {
    spaceId: SPACE,
    rootSessionId: ROOT,
    rootGeneration: 1,
    organizationId: ORG,
    templateId: 'brand-delivery',
    adopted: true,
    members: [
      member('member-one', 'no996-brand-copywriter'),
      member('member-two', 'no996-brand-copywriter'),
    ],
    ...extra,
  }
}

async function prepareBoundService(root: string, service = newService(root)) {
  await service.setBindingsRoot({ rootSessionId: ROOT })
  await service.setBindingsOrganization({
    organization: { organizationId: ORG, templateId: 'brand-delivery', adopted: true },
  })
  const roleInstanceId = stage3RoleInstanceId({
    spaceId: SPACE,
    organizationId: ORG,
    templateId: 'brand-delivery',
    roleId: 'copywriter',
  })
  const bound = await service.bindRole({
    roleId: 'copywriter',
    memberId: 'member-two',
    presetId: 'no996-brand-copywriter',
    evidence: evidence({
      roleId: 'copywriter',
      roleInstanceId,
      memberId: 'member-two',
      presetId: 'no996-brand-copywriter',
    }),
  })
  return { service, bound, roleInstanceId }
}

test('binding storage is versioned, atomic, read-only on GET, and does not touch legacy adoption state', async () => {
  await withRoot(async (root) => {
    const service = newService(root)
    const bindingsPath = join(root, 'stage3', 'bindings.json')
    const statePath = join(root, 'stage3', 'state.json')

    // Empty bindings are read-only: no directory or file is created.
    const initial = await service.getBindingsState()
    assert.deepEqual(initial, {
      version: STAGE3_ROUTING_STATE_VERSION,
      spaceId: SPACE,
      currentRootSessionId: null,
      rootGeneration: 0,
      organization: null,
      bindings: [],
      updatedAt: null,
    })
    await assert.rejects(() => readFile(bindingsPath, 'utf8'), (error: any) => error.code === 'ENOENT')
    await assert.rejects(() => readdir(join(root, 'stage3')), (error: any) => error.code === 'ENOENT')

    // Legacy adoption state stays byte-compatible and separate.
    const adopted = await service.adopt('brand-delivery')
    assert.equal(adopted.changed, true)
    const adoptionRaw = await readFile(statePath, 'utf8')
    assert.deepEqual(JSON.parse(adoptionRaw), {
      version: 1,
      adoptedTemplateId: 'brand-delivery',
      updatedAt: NOW_ISO,
    })
    const adoptionAgain = await service.adopt('brand-delivery')
    assert.equal(adoptionAgain.changed, false)
    assert.equal(await readFile(statePath, 'utf8'), adoptionRaw)
    const legacyInspection = inspectStage3LegacyAdoptionV1(adoptionRaw)
    assert.equal(legacyInspection.readOnly, true)
    assert.equal(legacyInspection.status, 'resolved')
    assert.equal(legacyInspection.mappings.length, 7)
    assert.equal(await readFile(statePath, 'utf8'), adoptionRaw, 'read-only mapping never writes legacy state')

    // Root switching is incremental/idempotent and persists generation for restart recognition.
    const rootSet = await service.setBindingsRoot({ rootSessionId: ROOT })
    assert.equal(rootSet.changed, true)
    assert.equal(rootSet.state.currentRootSessionId, ROOT)
    assert.equal(rootSet.state.rootGeneration, 1)
    const rootAgain = await service.setBindingsRoot({ rootSessionId: ROOT })
    assert.equal(rootAgain.changed, false)
    assert.equal(rootAgain.state.rootGeneration, 1)
    const stored = JSON.parse(await readFile(bindingsPath, 'utf8'))
    assert.equal(stored.version, 1)
    assert.equal(stored.spaceId, SPACE)
    assert.equal(stored.currentRootSessionId, ROOT)
    assert.equal(stored.rootGeneration, 1)

    const switched = await service.setBindingsRoot({ rootSessionId: 'root-session-2' })
    assert.equal(switched.changed, true)
    assert.equal(switched.state.rootGeneration, 2)
    const back = await service.setBindingsRoot({ rootSessionId: ROOT })
    assert.equal(back.state.rootGeneration, 3)
    assert.equal(back.state.currentRootSessionId, ROOT)

    // Organization adoption is explicit; duplicate adoption is idempotent.
    const orgSet = await service.setBindingsOrganization({
      organization: { organizationId: ORG, templateId: 'brand-delivery', adopted: true },
    })
    assert.equal(orgSet.changed, true)
    assert.equal(orgSet.state.organization?.organizationId, ORG)
    assert.equal(orgSet.state.organization?.adopted, true)
    const orgAgain = await service.setBindingsOrganization({
      organization: { organizationId: ORG, templateId: 'brand-delivery', adopted: true },
    })
    assert.equal(orgAgain.changed, false)
    const cleared = await service.setBindingsOrganization({ organization: null })
    assert.equal(cleared.changed, true)
    assert.equal(cleared.state.organization, null)

    // Invalid bodies fail closed with clear codes; storage files stay intact.
    await assert.rejects(() => service.setBindingsRoot({ rootSessionId: 42 }), (error: any) => error.code === 'INVALID_INPUT' && error.status === 400)
    await assert.rejects(() => service.setBindingsRoot({ rootSessionId: ROOT, extra: 1 }), (error: any) => error.code === 'INVALID_INPUT')
    await assert.rejects(
      () => service.setBindingsOrganization({ organization: { organizationId: ORG, templateId: 'unknown', adopted: true } }),
      (error: any) => error.code === 'INVALID_INPUT',
    )
    await assert.rejects(
      () => service.setBindingsOrganization({ organization: { organizationId: ORG, templateId: 'brand-delivery', adopted: true }, extra: 1 }),
      (error: any) => error.code === 'INVALID_INPUT',
    )
    // No leftover temp files after atomic writes.
    const files = await readdir(join(root, 'stage3'))
    assert.equal(files.some((name) => name.endsWith('.tmp')), false)
    assert.equal(files.includes('state.json'), true)
    assert.equal(files.includes('bindings.json'), true)
    assert.equal(await readFile(statePath, 'utf8'), adoptionRaw, 'binding writes never touch legacy adoption state')
  })
})

test('explicit binding persists across restart, survives list reversal, and binds only verified members', async () => {
  await withRoot(async (root) => {
    const service = newService(root)
    await service.setBindingsRoot({ rootSessionId: ROOT })
    await service.setBindingsOrganization({
      organization: { organizationId: ORG, templateId: 'brand-delivery', adopted: true },
    })
    const roleInstanceId = stage3RoleInstanceId({
      spaceId: SPACE,
      organizationId: ORG,
      templateId: 'brand-delivery',
      roleId: 'copywriter',
    })

    // No evidence -> refused, nothing written as a binding.
    await assert.rejects(
      () =>
        service.bindRole({
          roleId: 'copywriter',
          memberId: 'member-two',
          presetId: 'no996-brand-copywriter',
        }),
      (error: any) => error.code === 'MISSING_EVIDENCE' && error.status === 400,
    )
    assert.deepEqual((await service.getBindingsState()).bindings, [])

    // Evidence pointing at a different member -> refused.
    await assert.rejects(
      () =>
        service.bindRole({
          roleId: 'copywriter',
          memberId: 'member-two',
          presetId: 'no996-brand-copywriter',
          evidence: evidence({
            roleId: 'copywriter',
            roleInstanceId,
            memberId: 'member-one',
            presetId: 'no996-brand-copywriter',
          }),
        }),
      (error: any) => error.code === 'EVIDENCE_MISMATCH' && error.status === 400,
    )
    assert.deepEqual((await service.getBindingsState()).bindings, [])

    const bound = await service.bindRole({
      roleId: 'copywriter',
      memberId: 'member-two',
      presetId: 'no996-brand-copywriter',
      evidence: evidence({
        roleId: 'copywriter',
        roleInstanceId,
        memberId: 'member-two',
        presetId: 'no996-brand-copywriter',
      }),
    })
    assert.equal(bound.changed, true)
    assert.equal(bound.binding.status, 'active')
    assert.equal(bound.binding.memberId, 'member-two')
    assert.equal(bound.binding.spaceId, SPACE)
    assert.equal(bound.binding.rootSessionId, ROOT)
    assert.equal(bound.binding.rootGeneration, 1)
    assert.equal(bound.binding.organizationId, ORG)

    // Duplicate bind to a different member without explicit reassign -> 409.
    await assert.rejects(
      () =>
        service.bindRole({
          roleId: 'copywriter',
          memberId: 'member-one',
          presetId: 'no996-brand-copywriter',
          evidence: evidence({
            evidenceId: 'receipt-second',
            roleId: 'copywriter',
            roleInstanceId,
            memberId: 'member-one',
            presetId: 'no996-brand-copywriter',
          }),
        }),
      (error: any) => error.code === 'ALREADY_BOUND' && error.status === 409,
    )

    // Reopen/restart with a new service instance: the binding is still recognized.
    const reopened = newService(root, { spaceId: SPACE })
    const persisted = await reopened.getBindingsState()
    assert.equal(persisted.bindings.length, 1)
    assert.equal(persisted.bindings[0].memberId, 'member-two')

    // Resolve through the route with list order reversed: still member-two only.
    const resolved = await reopened.resolveBindings({
      context: resolveContext({
        members: [
          member('member-two', 'no996-brand-copywriter'),
          member('member-one', 'no996-brand-copywriter'),
        ],
      }),
    })
    const copy = resolved.roles.find((role) => role.roleId === 'copywriter')
    assert.equal(copy?.status, 'bound')
    assert.equal(copy?.memberId, 'member-two')
    assert.equal(copy?.evidenceId, 'receipt-copywriter-member-two')
    assert.equal(copy?.evidenceKind, 'dispatch-receipt')
    assert.equal(resolved.roles.find((role) => role.roleId === 'content-supervisor')?.memberId, null)

    // Member no longer visible -> missing-member, no misroute.
    const missing = await reopened.resolveBindings({
      context: resolveContext({ members: [member('member-one', 'no996-brand-copywriter')] }),
    })
    assert.equal(missing.roles.find((role) => role.roleId === 'copywriter')?.status, 'missing-member')
    assert.equal(missing.roles.find((role) => role.roleId === 'copywriter')?.memberId, null)

    // Explicit reassign supersedes old record, and old official session is not deleted by us.
    const reassigned = await reopened.bindRole({
      mode: 'reassign',
      roleId: 'copywriter',
      memberId: 'member-one',
      presetId: 'no996-brand-copywriter',
      evidence: evidence({
        evidenceId: 'receipt-reassign',
        roleId: 'copywriter',
        roleInstanceId,
        memberId: 'member-one',
        presetId: 'no996-brand-copywriter',
      }),
    })
    assert.equal(reassigned.changed, true)
    assert.equal(reassigned.state.bindings.length, 2)
    assert.equal(reassigned.state.bindings[0].status, 'superseded')
    assert.equal(reassigned.state.bindings[1].status, 'active')
    const afterReassign = await reopened.resolveBindings({ context: resolveContext() })
    assert.equal(afterReassign.roles.find((role) => role.roleId === 'copywriter')?.memberId, 'member-one')

    // Disable -> disabled state; record kept, official sessions untouched.
    const disabled = await reopened.disableBinding({ roleInstanceId })
    assert.equal(disabled.changed, true)
    assert.equal(disabled.bindings[0].status, 'disabled')
    const afterDisable = await reopened.resolveBindings({ context: resolveContext() })
    const disabledCopy = afterDisable.roles.find((role) => role.roleId === 'copywriter')
    assert.equal(disabledCopy?.status, 'disabled')
    assert.equal(disabledCopy?.reason, 'BINDING_DISABLED')
    assert.equal(disabledCopy?.memberId, null)
    await assert.rejects(
      () => reopened.disableBinding({ bindingId: 'missing-binding' }),
      (error: any) => error.code === 'BINDING_NOT_FOUND' && error.status === 404,
    )
    await assert.rejects(() => reopened.bindRole({ roleId: 'copywriter' }), (error: any) => error.code === 'INVALID_INPUT')
    await assert.rejects(
      () => reopened.bindRole({ roleId: 'copywriter', memberId: 'member-one', presetId: 'no996-brand-copywriter', evidence: evidence({ roleId: 'copywriter', roleInstanceId, memberId: 'member-one', presetId: 'no996-brand-copywriter' }), extra: true }),
      (error: any) => error.code === 'INVALID_INPUT',
    )
  })
})

test('corrupted or cross-space binding files fail closed and are never overwritten', async () => {
  await withRoot(async (root) => {
    const dir = join(root, 'stage3')
    await mkdir(dir, { recursive: true })
    const bindingsPath = join(dir, 'bindings.json')
    const service = newService(root)
    await service.setBindingsRoot({ rootSessionId: ROOT })
    const original = await readFile(bindingsPath, 'utf8')

    const corruptCases: Array<[string, string]> = [
      ['broken json', '{not-json'],
      ['wrong version', JSON.stringify({ ...JSON.parse(original), version: 2 })],
      ['unknown field', JSON.stringify({ ...JSON.parse(original), extra: true })],
    ]
    for (const [label, content] of corruptCases) {
      await writeFile(bindingsPath, content, 'utf8')
      await assert.rejects(
        () => service.getBindingsState(),
        (error: any) => error.code === 'STORAGE_UNAVAILABLE' && error.status === 503,
        label,
      )
      await assert.rejects(
        () => service.bindRole({ roleId: 'copywriter', memberId: 'm', presetId: 'no996-brand-copywriter', evidence: {} }),
        (error: any) => error.code === 'STORAGE_UNAVAILABLE' && error.status === 503,
        label,
      )
      assert.equal(await readFile(bindingsPath, 'utf8'), content, `${label} must not be overwritten`)
    }

    // A valid file for another space is rejected rather than re-used.
    const otherSpace = newService(root, { spaceId: 'space-b' })
    await rm(bindingsPath, { force: true })
    await otherSpace.setBindingsRoot({ rootSessionId: 'root-b' })
    const otherSpaceRaw = await readFile(bindingsPath, 'utf8')
    assert.equal(JSON.parse(otherSpaceRaw).spaceId, 'space-b')
    await assert.rejects(
      () => service.getBindingsState(),
      (error: any) => error.code === 'STORAGE_UNAVAILABLE' && error.status === 503,
    )
    await assert.rejects(
      () => service.bindRole({ roleId: 'copywriter', memberId: 'm', presetId: 'no996-brand-copywriter', evidence: {} }),
      (error: any) => error.code === 'STORAGE_UNAVAILABLE' && error.status === 503,
    )
    assert.equal(await readFile(bindingsPath, 'utf8'), otherSpaceRaw)

    // Evidence-mismatched binding record is rejected at load time too.
    await writeFile(bindingsPath, original, 'utf8')
    const validService = newService(root)
    await validService.setBindingsOrganization({
      organization: { organizationId: ORG, templateId: 'brand-delivery', adopted: true },
    })
    const roleInstanceId = stage3RoleInstanceId({
      spaceId: SPACE,
      organizationId: ORG,
      templateId: 'brand-delivery',
      roleId: 'copywriter',
    })
    const bound = await validService.bindRole({
      roleId: 'copywriter',
      memberId: 'member-one',
      presetId: 'no996-brand-copywriter',
      evidence: evidence({
        roleId: 'copywriter',
        roleInstanceId,
        memberId: 'member-one',
        presetId: 'no996-brand-copywriter',
      }),
    })
    assert.equal(bound.changed, true)
    const tampered = JSON.parse(await readFile(bindingsPath, 'utf8'))
    tampered.bindings[0].evidence.memberId = 'member-two'
    const tamperedRaw = JSON.stringify(tampered)
    await writeFile(bindingsPath, tamperedRaw, 'utf8')
    await assert.rejects(
      () => validService.getBindingsState(),
      (error: any) => error.code === 'STORAGE_UNAVAILABLE' && error.status === 503,
    )
    assert.equal(await readFile(bindingsPath, 'utf8'), tamperedRaw)
  })
})

test('stage3 routes expose read-only bindings state plus explicit root/organization/bind/disable/resolve actions', async () => {
  await withRoot(async (root) => {
    const service = newService(root)
    assert.equal(await handleStage3Route({ method: 'GET', path: '/local/v1/other', body: undefined, service }), null)
    assert.equal(
      await handleStage3Route({ method: 'GET', path: `${STAGE3_API}/bindings/unknown`, body: undefined, service }),
      null,
    )

    const empty = await handleStage3Route({ method: 'GET', path: `${STAGE3_API}/bindings`, body: undefined, service })
    assert.equal(empty?.status, 200)
    assert.equal((empty?.body as any).version, 1)
    assert.deepEqual((empty?.body as any).bindings, [])
    assert.equal(
      (await handleStage3Route({ method: 'POST', path: `${STAGE3_API}/bindings`, body: {}, service }))?.status,
      405,
    )

    const rootRoute = await handleStage3Route({
      method: 'POST',
      path: `${STAGE3_API}/bindings/root`,
      body: { rootSessionId: ROOT },
      service,
    })
    assert.equal(rootRoute?.status, 200)
    assert.equal((rootRoute?.body as any).changed, true)
    assert.equal((rootRoute?.body as any).state.currentRootSessionId, ROOT)
    assert.equal(
      (await handleStage3Route({ method: 'GET', path: `${STAGE3_API}/bindings/root`, body: undefined, service }))?.status,
      405,
    )

    const orgRoute = await handleStage3Route({
      method: 'POST',
      path: `${STAGE3_API}/bindings/organization`,
      body: { organization: { organizationId: ORG, templateId: 'brand-delivery', adopted: true } },
      service,
    })
    assert.equal(orgRoute?.status, 200)
    assert.equal((orgRoute?.body as any).changed, true)
    assert.equal(
      (await handleStage3Route({ method: 'GET', path: `${STAGE3_API}/bindings/organization`, body: undefined, service }))?.status,
      405,
    )

    const roleInstanceId = stage3RoleInstanceId({
      spaceId: SPACE,
      organizationId: ORG,
      templateId: 'brand-delivery',
      roleId: 'copywriter',
    })
    const bindRoute = await handleStage3Route({
      method: 'POST',
      path: `${STAGE3_API}/bindings/bind`,
      body: {
        roleId: 'copywriter',
        memberId: 'member-two',
        presetId: 'no996-brand-copywriter',
        evidence: evidence({
          roleId: 'copywriter',
          roleInstanceId,
          memberId: 'member-two',
          presetId: 'no996-brand-copywriter',
        }),
      },
      service,
    })
    assert.equal(bindRoute?.status, 200)
    assert.equal((bindRoute?.body as any).changed, true)
    assert.equal((bindRoute?.body as any).binding.memberId, 'member-two')
    assert.equal(
      (await handleStage3Route({ method: 'GET', path: `${STAGE3_API}/bindings/bind`, body: undefined, service }))?.status,
      405,
    )

    const resolveRoute = await handleStage3Route({
      method: 'POST',
      path: `${STAGE3_API}/bindings/resolve`,
      body: { context: resolveContext() },
      service,
    })
    assert.equal(resolveRoute?.status, 200)
    const copy = (resolveRoute?.body as any).roles.find((role: any) => role.roleId === 'copywriter')
    assert.equal(copy.status, 'bound')
    assert.equal(copy.memberId, 'member-two')
    assert.equal((resolveRoute?.body as any).allBound, false)

    const disableRoute = await handleStage3Route({
      method: 'POST',
      path: `${STAGE3_API}/bindings/disable`,
      body: { roleInstanceId },
      service,
    })
    assert.equal(disableRoute?.status, 200)
    assert.equal((disableRoute?.body as any).changed, true)
    assert.equal((disableRoute?.body as any).bindings[0].status, 'disabled')
    assert.equal(
      (await handleStage3Route({ method: 'GET', path: `${STAGE3_API}/bindings/disable`, body: undefined, service }))?.status,
      405,
    )

    // Existing routes stay unchanged after binding operations.
    const state = await handleStage3Route({ method: 'GET', path: `${STAGE3_API}/state`, body: undefined, service })
    assert.equal(state?.status, 200)
    assert.equal((state?.body as any).adoptedTemplateId, null)
    const adopted = await handleStage3Route({
      method: 'POST',
      path: `${STAGE3_API}/adopt`,
      body: { templateId: 'selfmedia-ops' },
      service,
    })
    assert.equal(adopted?.status, 200)
    assert.equal((adopted?.body as any).state.presetIds.length, 4)
  })
})
