import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createSpaceManager } from '../../../server/spaces/index.ts'
import { createControlServer, type ControlServerHandle } from '../../../server/control/index.ts'
import type { SpaceActivity, SpaceManager, SpaceResult } from '../../../shared/space-contract.ts'
import { createFakeHost } from '../control/fake-host.ts'

/**
 * 第 07 步补验：按空间插件策略的两个后端边界。
 * 1) 同一 SpaceManager / 真实控制面 HTTP 上的并发策略保存（不丢写、不损坏注册表）。
 * 2) 活跃任务 / 待审批（activityProbe）下的 SPACE_BUSY 停止保护与新策略重启生效流程。
 * 只使用临时目录、合成数据与 fake runtime；不启动真实 Host、不读真实 profile、不用凭据。
 */

const PLUGIN_IDS = [
  'no996-workbench-brand',
  'no996-workbench-memory',
  'no996-workbench-knowledge',
  'no996-workbench-business',
  'no996-workbench-team-presets',
] as const

const ALIASES: Record<string, string> = {
  '@no996/workbench-brand': 'no996-workbench-brand',
  '@no996/workbench-memory': 'no996-workbench-memory',
  '@no996/workbench-knowledge': 'no996-workbench-knowledge',
  '@no996/workbench-business': 'no996-workbench-business',
  '@no996/workbench-team-presets': 'no996-workbench-team-presets',
}

function canonicalize(input: readonly string[]): string[] {
  const wanted = new Set(input.map((id) => ALIASES[id] ?? id))
  return PLUGIN_IDS.filter((id) => wanted.has(id))
}

function maskPolicy(mask: number): string[] {
  return PLUGIN_IDS.filter((_, index) => (mask & (1 << index)) !== 0)
}

/** 20 个互不相同的合法非空策略（canonical 顺序）。 */
const CONCURRENT_POLICIES: readonly (readonly string[])[] = Array.from(
  { length: 20 },
  (_, index) => maskPolicy(index + 1),
)

const ALLOWED_POLICIES = new Set(
  Array.from({ length: 32 }, (_, mask) => JSON.stringify(maskPolicy(mask))),
)

const EXPECTED_SPACE_KEYS = [
  'createdAt',
  'disabledPlugins',
  'id',
  'label',
  'lastError',
  'loopbackHost',
  'mounted',
  'revision',
  'state',
  'updatedAt',
]

function value<T>(result: SpaceResult<T>): T {
  assert.equal(result.ok, true, result.ok ? '' : `${result.error.code} ${result.error.message}`)
  return (result as { ok: true; value: T }).value
}

function failureCode<T>(result: SpaceResult<T>): string {
  assert.equal(result.ok, false)
  return result.ok ? '' : result.error.code
}

interface RegistrySpace {
  id: string
  label: string
  state: string
  revision: number
  createdAt: string
  updatedAt: string
  lastError: unknown
  mounted: boolean
  loopbackHost: string
  disabledPlugins: string[]
  [key: string]: unknown
}

interface RegistryFile {
  version: number
  spaces: RegistrySpace[]
}

async function readRegistry(root: string): Promise<RegistryFile> {
  const text = await readFile(join(root, '.spaces-registry.json'), 'utf8')
  const parsed = JSON.parse(text) as RegistryFile
  assert.equal(parsed.version, 1)
  assert.ok(Array.isArray(parsed.spaces))
  const ids = parsed.spaces.map((item) => item.id)
  assert.equal(new Set(ids).size, ids.length, 'registry must not contain duplicate space ids')
  return parsed
}

async function assertNoTempOrLock(root: string): Promise<void> {
  const entries = await readdir(root, { withFileTypes: true })
  const names = entries.map((entry) => entry.name)
  assert.deepEqual(
    names.filter((name) => name.endsWith('.tmp')),
    [],
    'no temporary registry files may remain after settled writes',
  )
  assert.equal(names.includes('.spaces-registry.lock'), false, 'registry lock must be released')
}

interface HttpHarness {
  root: string
  manager: SpaceManager
  host: ReturnType<typeof createFakeHost>
  server: ControlServerHandle
  token: string
  activity: Map<string, SpaceActivity>
  call(path: string, options?: {
    method?: string
    body?: unknown
    headers?: Record<string, string>
  }): Promise<{ status: number; json: any; headers: Headers }>
  close(): Promise<void>
}

async function makeHttpHarness(options: { activity?: Map<string, SpaceActivity> } = {}): Promise<HttpHarness> {
  const root = await mkdtemp(join(tmpdir(), 'no996-policy-boundaries-'))
  const host = createFakeHost()
  const activity = options.activity ?? new Map<string, SpaceActivity>()
  const manager = createSpaceManager({
    rootDir: root,
    runtimeFactory: host.factory,
    idleTtlMs: 60_000,
    activityProbe: (spaceId) => activity.get(spaceId) ?? { activeTasks: 0, pendingApprovals: 0 },
  })
  let server: ControlServerHandle
  try {
    // 端口 0 + 一次性 bootstrap code，与真实控制面同一启动/认证路径。
    server = await createControlServer({ manager, port: 0, bootstrapTtlMs: 60_000 })
    const code = new URLSearchParams(server.bootstrapUrl.split('#')[1] ?? '').get('bootstrap') ?? ''
    assert.ok(code.length >= 16, 'bootstrap code issued')
    const loginRes = await fetch(`${server.origin}/local/v1/control/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: server.origin, 'Sec-Fetch-Site': 'same-origin' },
      body: JSON.stringify({ code }),
    })
    assert.equal(loginRes.status, 200)
    const loginPayload = await loginRes.json() as { ok: boolean; value: { accessToken: string } }
    assert.equal(loginPayload.ok, true)
    const token = loginPayload.value.accessToken
    assert.ok(token.length >= 16)
    async function call(path: string, callOptions: {
      method?: string
      body?: unknown
      headers?: Record<string, string>
    } = {}) {
      const method = callOptions.method ?? 'GET'
      const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
        Origin: server.origin,
        'Sec-Fetch-Site': 'same-origin',
        ...(callOptions.headers ?? {}),
      }
      let body: string | undefined
      if (callOptions.body !== undefined) {
        headers['Content-Type'] = 'application/json'
        body = JSON.stringify(callOptions.body)
      }
      const response = await fetch(`${server.origin}${path}`, { method, headers, body, redirect: 'manual' })
      let json: any = null
      try { json = await response.json() } catch { json = null }
      return { status: response.status, json, headers: response.headers }
    }
    return {
      root,
      manager,
      host,
      server,
      token,
      activity,
      call,
      async close() {
        await server.close().catch(() => undefined)
        await manager.shutdown().catch(() => undefined)
        await rm(root, { recursive: true, force: true })
      },
    }
  } catch (error) {
    await manager.shutdown().catch(() => undefined)
    await rm(root, { recursive: true, force: true })
    throw error
  }
}

test('concurrent updatePluginPolicy calls on one SpaceManager serialize atomically and persist the last committed policy', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-policy-boundaries-'))
  const host = createFakeHost()
  const manager = createSpaceManager({
    rootDir: root,
    runtimeFactory: host.factory,
    idleTtlMs: 60_000,
  })
  try {
    const a = value(await manager.create({ id: 'space-a', label: '甲' }))
    const b = value(await manager.create({ id: 'space-b', label: '乙' }))
    assert.equal(a.revision, 1)
    assert.equal(b.revision, 1)

    const settled = await Promise.allSettled(
      CONCURRENT_POLICIES.map((policy) => manager.updatePluginPolicy('space-a', { disabledPlugins: policy })),
    )
    assert.deepEqual(
      settled.filter((item) => item.status === 'rejected'),
      [],
      'no promise rejection (ENOENT/EPERM/JSON/lock errors) is allowed',
    )
    const results = settled.map((item, index) => {
      assert.equal(item.status, 'fulfilled', `call ${index} must fulfill`)
      if (item.status !== 'fulfilled') throw new Error('unreachable')
      return { index, result: value(item.value) }
    })

    for (const { index, result } of results) {
      assert.equal(result.restartRequired, false, `stopped space call ${index} needs no restart`)
      assert.deepEqual(result.disabledPlugins, CONCURRENT_POLICIES[index])
      assert.deepEqual(result.space.disabledPlugins, CONCURRENT_POLICIES[index])
      assert.deepEqual(result.disabledPlugins, canonicalize(result.disabledPlugins), 'canonical order')
      assert.ok(ALLOWED_POLICIES.has(JSON.stringify(result.disabledPlugins)), 'policy is a preset legal subset')
      assert.equal(result.space.id, 'space-a')
      assert.equal(result.space.label, '甲')
    }

    const sortedByRevision = [...results].sort(
      (left, right) => left.result.space.revision - right.result.space.revision,
    )
    assert.deepEqual(
      sortedByRevision.map(({ result }) => result.space.revision),
      Array.from({ length: 20 }, (_, index) => a.revision + 1 + index),
      'each distinct change increments revision exactly once, no lost update',
    )
    const finalResult = sortedByRevision.at(-1)!.result
    assert.deepEqual(
      finalResult.disabledPlugins,
      CONCURRENT_POLICIES[CONCURRENT_POLICIES.length - 1],
      'FIFO serialization commits the last call last',
    )

    const aNow = value(await manager.get('space-a'))
    assert.deepEqual(aNow.disabledPlugins, finalResult.disabledPlugins)
    assert.equal(aNow.revision, finalResult.space.revision)
    assert.equal(aNow.createdAt, a.createdAt)
    assert.equal(aNow.updatedAt, finalResult.space.updatedAt)
    assert.equal(aNow.state, 'stopped')

    const listed = value(await manager.list())
    assert.deepEqual(listed.map((item) => item.id), ['space-a', 'space-b'])
    const listedA = listed.find((item) => item.id === 'space-a')!
    const listedB = listed.find((item) => item.id === 'space-b')!
    assert.deepEqual(listedA.disabledPlugins, finalResult.disabledPlugins)
    assert.equal(listedA.revision, finalResult.space.revision)
    assert.deepEqual(listedA, aNow)
    assert.deepEqual(listedB.disabledPlugins, [])
    assert.equal(listedB.revision, b.revision)
    assert.equal(listedB.label, '乙')

    const registry = await readRegistry(root)
    assert.equal(registry.spaces.length, 2)
    assert.deepEqual(registry.spaces.map((item) => item.id), ['space-a', 'space-b'])
    const record = registry.spaces.find((item) => item.id === 'space-a')!
    assert.deepEqual(Object.keys(record).sort(), EXPECTED_SPACE_KEYS, 'no persisted field is lost')
    assert.equal(record.id, 'space-a')
    assert.equal(record.label, '甲')
    assert.equal(record.state, 'stopped')
    assert.equal(record.revision, finalResult.space.revision)
    assert.equal(record.createdAt, a.createdAt)
    assert.equal(record.updatedAt, aNow.updatedAt)
    assert.equal(record.lastError, null)
    assert.equal(record.mounted, true)
    assert.equal(record.loopbackHost, '127.0.0.1')
    assert.deepEqual(record.disabledPlugins, finalResult.disabledPlugins)
    assert.deepEqual(record.disabledPlugins, canonicalize(record.disabledPlugins), 'no duplicate or out-of-order ids')
    assert.equal(new Set(record.disabledPlugins).size, record.disabledPlugins.length)
    assert.ok(ALLOWED_POLICIES.has(JSON.stringify(record.disabledPlugins)))
    const recordB = registry.spaces.find((item) => item.id === 'space-b')!
    assert.deepEqual(recordB.disabledPlugins, [])
    assert.equal(recordB.revision, b.revision)
    assert.equal(recordB.label, '乙')
    assert.equal(host.counts.starts, 0, 'policy writes never start a runtime')
    assert.equal(host.counts.closes, 0)
    await assertNoTempOrLock(root)
  } finally {
    await manager.shutdown().catch(() => undefined)
    await rm(root, { recursive: true, force: true })
  }
})

test('concurrent HTTP plugin-policy saves through real control server serialize without 500 and agree with disk and summary', async () => {
  const h = await makeHttpHarness()
  try {
    const createdA = await h.call('/local/v1/spaces', { method: 'POST', body: { id: 'space-a', label: '甲' } })
    assert.equal(createdA.status, 201)
    const createdB = await h.call('/local/v1/spaces', { method: 'POST', body: { id: 'space-b', label: '乙' } })
    assert.equal(createdB.status, 201)
    const started = await h.call('/local/v1/spaces/space-a/start', { method: 'POST' })
    assert.equal(started.status, 200)
    assert.equal(started.json.value.space.summary.state, 'ready')
    assert.equal(h.host.counts.startsBySpace['space-a'], 1)
    const listedBefore = await h.call('/local/v1/spaces')
    assert.equal(listedBefore.status, 200)
    const baseRevision = listedBefore.json.value.spaces
      .find((view: any) => view.summary.id === 'space-a')
      .summary.revision as number

    // 第 5 个请求用包名别名，验证并发下仍规范化去重为 canonical 顺序。
    const inputs = CONCURRENT_POLICIES.map((policy, index) => index === 4
      ? policy.map((id) => `@no996/workbench-${id.slice('no996-workbench-'.length)}`)
      : [...policy])

    const validRequests = inputs.map((input, index) => h.call(
      '/local/v1/spaces/space-a/plugin-policy',
      { method: 'POST', body: { disabledPlugins: input } },
    ).then((res) => ({ index, input, res })))
    const invalidRequests = [
      h.call('/local/v1/spaces/space-a/plugin-policy', {
        method: 'POST', body: { disabledPlugins: ['no996-workbench-not-real'] },
      }).then((res) => ({ kind: 'unknown-id', res })),
      h.call('/local/v1/spaces/space-a/plugin-policy', {
        method: 'POST', body: { disabledPlugins: [], extra: true },
      }).then((res) => ({ kind: 'extra-field', res })),
      h.call('/local/v1/spaces/space-a/plugin-policy', {
        method: 'POST', body: { disabledPlugins: [42] },
      }).then((res) => ({ kind: 'non-string', res })),
    ]
    const [validResults, invalidResults] = await Promise.all([
      Promise.all(validRequests),
      Promise.all(invalidRequests),
    ])

    for (const { index, input, res } of validResults) {
      assert.equal(res.status, 200, `request ${index}: ${JSON.stringify(res.json)}`)
      assert.notEqual(res.status, 500)
      assert.equal(res.json.ok, true)
      const expected = canonicalize(input)
      assert.deepEqual(res.json.value.disabledPlugins, expected, `request ${index} canonical policy`)
      assert.deepEqual(res.json.value.space.summary.disabledPlugins, expected)
      assert.ok(ALLOWED_POLICIES.has(JSON.stringify(expected)))
      assert.deepEqual(res.json.value.disabledPlugins, canonicalize(res.json.value.disabledPlugins))
      // 空间正在运行且每个请求都改变了策略：必须提示需要重启，且不得热重启。
      assert.equal(res.json.value.restartRequired, true, `request ${index} changed a running space`)
      assert.equal(res.json.value.space.instance.running, true)
    }
    for (const { kind, res } of invalidResults) {
      assert.equal(res.status, 400, `${kind} must be a clear 400, never a 500`)
      assert.equal(res.json.ok, false)
      if (kind === 'unknown-id') assert.equal(res.json.error.code, 'SPACE_INVALID_PLUGIN_POLICY')
      else assert.equal(res.json.error.code, 'CONTROL_INVALID_INPUT')
    }

    const revisions = validResults.map(({ res }) => res.json.value.space.summary.revision as number)
    assert.equal(new Set(revisions).size, 20, '20 distinct policy changes have 20 distinct revisions')
    assert.equal(Math.min(...revisions), baseRevision + 1)
    assert.equal(Math.max(...revisions), baseRevision + 20)
    const final = validResults.reduce((best, item) => (
      item.res.json.value.space.summary.revision > best.res.json.value.space.summary.revision ? item : best
    ))
    assert.equal(final.res.json.value.space.summary.revision, Math.max(...revisions))

    const listed = await h.call('/local/v1/spaces')
    assert.equal(listed.status, 200)
    const viewA = listed.json.value.spaces.find((view: any) => view.summary.id === 'space-a')
    const viewB = listed.json.value.spaces.find((view: any) => view.summary.id === 'space-b')
    assert.deepEqual(viewA.summary.disabledPlugins, final.res.json.value.disabledPlugins)
    assert.equal(viewA.summary.revision, final.res.json.value.space.summary.revision)
    assert.equal(viewA.summary.state, 'ready')
    assert.equal(viewA.instance.running, true)
    assert.deepEqual(viewB.summary.disabledPlugins, [])
    assert.equal(viewB.summary.revision, 1)
    assert.equal(viewB.instance.running, false)

    const registry = await readRegistry(h.root)
    assert.deepEqual(registry.spaces.map((item) => item.id), ['space-a', 'space-b'])
    const recordA = registry.spaces.find((item) => item.id === 'space-a')!
    assert.equal(recordA.state, 'ready')
    assert.equal(recordA.revision, final.res.json.value.space.summary.revision)
    assert.deepEqual(recordA.disabledPlugins, final.res.json.value.disabledPlugins)
    assert.deepEqual(recordA.disabledPlugins, canonicalize(recordA.disabledPlugins))
    assert.ok(ALLOWED_POLICIES.has(JSON.stringify(recordA.disabledPlugins)))
    assert.deepEqual(registry.spaces.find((item) => item.id === 'space-b')?.disabledPlugins, [])

    assert.equal(h.host.counts.startsBySpace['space-a'], 1, 'no hot restart during concurrent saves')
    assert.equal(h.host.counts.closesBySpace['space-a'] ?? 0, 0, 'no runtime close during concurrent saves')
    await assertNoTempOrLock(h.root)
  } finally {
    await h.close()
  }
})

test('manager policy update and stop honor activityProbe: busy preserves running instance and policy, clears only after tasks and approvals drain', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-policy-boundaries-'))
  const host = createFakeHost()
  const activity = new Map<string, SpaceActivity>()
  const manager = createSpaceManager({
    rootDir: root,
    runtimeFactory: host.factory,
    idleTtlMs: 60_000,
    activityProbe: (spaceId) => activity.get(spaceId) ?? { activeTasks: 0, pendingApprovals: 0 },
  })
  try {
    value(await manager.create({ id: 'space-a', label: '甲' }))
    activity.set('space-a', { activeTasks: 1, pendingApprovals: 0 })
    const lease = value(await manager.acquire('space-a'))
    assert.equal(host.counts.startsBySpace['space-a'], 1)
    assert.deepEqual(host.counts.requests.at(-1)?.disabledPlugins, [])
    assert.equal(value(await manager.get('space-a')).state, 'ready')
    const initialInspect = value(await manager.inspect('space-a'))
    assert.equal(initialInspect.running, true)
    assert.deepEqual(initialInspect.activity, { activeTasks: 1, pendingApprovals: 0 })
    assert.ok(initialInspect.retainReasons.includes('active-tasks'))

    const savedPolicy = ['no996-workbench-brand', 'no996-workbench-memory']
    const updated = value(await manager.updatePluginPolicy('space-a', {
      disabledPlugins: ['no996-workbench-memory', '@no996/workbench-brand'],
    }))
    assert.equal(updated.restartRequired, true, 'running instance requires explicit restart')
    assert.deepEqual(updated.disabledPlugins, savedPolicy)
    assert.deepEqual(updated.space.disabledPlugins, savedPolicy)
    const savedRevision = updated.space.revision
    assert.equal(host.counts.starts, 1, 'policy update never starts/restarts runtime')
    assert.equal(host.counts.closes, 0, 'policy update never closes runtime')
    assert.equal(value(await manager.inspect('space-a')).running, true)
    assert.deepEqual([...value(await manager.get('space-a')).disabledPlugins], savedPolicy)
    let disk = await readRegistry(root)
    assert.deepEqual(disk.spaces.find((item) => item.id === 'space-a')?.disabledPlugins, savedPolicy)
    assert.equal(disk.spaces.find((item) => item.id === 'space-a')?.revision, savedRevision)

    // 活跃任务 > 0：stop 必须拒绝且保留实例、状态、修订与策略。
    assert.equal(failureCode(await manager.stop('space-a')), 'SPACE_BUSY')
    let inspect = value(await manager.inspect('space-a'))
    assert.equal(inspect.running, true)
    assert.deepEqual(inspect.activity, { activeTasks: 1, pendingApprovals: 0 })
    assert.ok(inspect.retainReasons.includes('active-tasks'))
    assert.equal(inspect.leaseCount, 1)
    assert.equal(value(await manager.get('space-a')).state, 'ready')
    assert.equal(value(await manager.get('space-a')).revision, savedRevision)
    assert.deepEqual([...value(await manager.get('space-a')).disabledPlugins], savedPolicy)
    assert.equal(host.counts.starts, 1)
    assert.equal(host.counts.closes, 0)
    disk = await readRegistry(root)
    assert.equal(disk.spaces.find((item) => item.id === 'space-a')?.state, 'ready')
    assert.deepEqual(disk.spaces.find((item) => item.id === 'space-a')?.disabledPlugins, savedPolicy)

    // 待审批 > 0：即使活跃任务清零，stop 仍然 SPACE_BUSY。
    activity.set('space-a', { activeTasks: 0, pendingApprovals: 1 })
    assert.equal(failureCode(await manager.stop('space-a')), 'SPACE_BUSY')
    inspect = value(await manager.inspect('space-a'))
    assert.equal(inspect.running, true)
    assert.deepEqual(inspect.activity, { activeTasks: 0, pendingApprovals: 1 })
    assert.ok(inspect.retainReasons.includes('pending-approvals'))
    assert.equal(inspect.retainReasons.includes('active-tasks'), false)
    assert.equal(inspect.leaseCount, 1)
    assert.equal(value(await manager.get('space-a')).state, 'ready')
    assert.equal(value(await manager.get('space-a')).revision, savedRevision)
    assert.equal(host.counts.starts, 1)
    assert.equal(host.counts.closes, 0)
    disk = await readRegistry(root)
    assert.equal(disk.spaces.find((item) => item.id === 'space-a')?.state, 'ready')
    assert.deepEqual(disk.spaces.find((item) => item.id === 'space-a')?.disabledPlugins, savedPolicy)

    // busy 状态下非法策略仍被拒绝，且不改策略/修订/运行实例。
    assert.equal(
      failureCode(await manager.updatePluginPolicy('space-a', { disabledPlugins: ['no996-workbench-not-real'] })),
      'SPACE_INVALID_PLUGIN_POLICY',
    )
    assert.equal(
      failureCode(await manager.updatePluginPolicy('space-a', { disabledPlugins: ['@no996/unknown'] })),
      'SPACE_INVALID_PLUGIN_POLICY',
    )
    assert.equal(value(await manager.get('space-a')).revision, savedRevision)
    assert.deepEqual([...value(await manager.get('space-a')).disabledPlugins], savedPolicy)
    disk = await readRegistry(root)
    assert.equal(disk.spaces.find((item) => item.id === 'space-a')?.revision, savedRevision)
    assert.deepEqual(disk.spaces.find((item) => item.id === 'space-a')?.disabledPlugins, savedPolicy)
    assert.equal(host.counts.starts, 1)
    assert.equal(host.counts.closes, 0)

    // 两者清零后才允许停止；停止后策略仍在磁盘。
    activity.set('space-a', { activeTasks: 0, pendingApprovals: 0 })
    const stopped = value(await manager.stop('space-a'))
    assert.equal(stopped.state, 'stopped')
    assert.equal(host.counts.closesBySpace['space-a'], 1)
    inspect = value(await manager.inspect('space-a'))
    assert.equal(inspect.running, false)
    assert.deepEqual(inspect.activity, { activeTasks: 0, pendingApprovals: 0 })
    assert.equal(value(await manager.get('space-a')).state, 'stopped')
    disk = await readRegistry(root)
    assert.equal(disk.spaces.find((item) => item.id === 'space-a')?.state, 'stopped')
    assert.deepEqual(disk.spaces.find((item) => item.id === 'space-a')?.disabledPlugins, savedPolicy)
    await lease.release()

    // 新启动收到持久策略。
    const next = value(await manager.acquire('space-a'))
    assert.equal(next.space.state, 'ready')
    assert.equal(host.counts.startsBySpace['space-a'], 2)
    const restartedRequest = host.counts.requests.filter((request) => request.spaceId === 'space-a').at(-1)
    assert.deepEqual(restartedRequest?.disabledPlugins, savedPolicy)
    assert.deepEqual([...value(await manager.get('space-a')).disabledPlugins], savedPolicy)
    assert.equal(value(await manager.stop('space-a')).state, 'stopped')
    await next.release()
  } finally {
    await manager.shutdown().catch(() => undefined)
    await rm(root, { recursive: true, force: true })
  }
})

test('HTTP policy save and stop under busy activity: 409 SPACE_BUSY preserves running state and policy, invalid policy 400, restart applies saved policy', async () => {
  const activity = new Map<string, SpaceActivity>()
  activity.set('space-a', { activeTasks: 1, pendingApprovals: 0 })
  const h = await makeHttpHarness({ activity })
  try {
    const created = await h.call('/local/v1/spaces', { method: 'POST', body: { id: 'space-a', label: '甲' } })
    assert.equal(created.status, 201)
    const started = await h.call('/local/v1/spaces/space-a/start', { method: 'POST' })
    assert.equal(started.status, 200)
    assert.equal(started.json.value.space.summary.state, 'ready')
    assert.equal(h.host.counts.startsBySpace['space-a'], 1)

    const savedPolicy = ['no996-workbench-brand', 'no996-workbench-memory']
    const saved = await h.call('/local/v1/spaces/space-a/plugin-policy', {
      method: 'POST',
      body: { disabledPlugins: savedPolicy },
    })
    assert.equal(saved.status, 200)
    assert.equal(saved.json.ok, true)
    assert.equal(saved.json.value.restartRequired, true)
    assert.deepEqual(saved.json.value.disabledPlugins, savedPolicy)
    assert.equal(saved.json.value.space.instance.running, true)
    assert.deepEqual(saved.json.value.space.instance.activity, { activeTasks: 1, pendingApprovals: 0 })
    const savedRevision = saved.json.value.space.summary.revision as number
    assert.equal(h.host.counts.starts, 1)
    assert.equal(h.host.counts.closes, 0)
    let disk = await readRegistry(h.root)
    assert.deepEqual(disk.spaces.find((item) => item.id === 'space-a')?.disabledPlugins, savedPolicy)
    assert.equal(disk.spaces.find((item) => item.id === 'space-a')?.revision, savedRevision)

    // 活跃任务保护（经真实 HTTP 控制面）。
    const busyTasks = await h.call('/local/v1/spaces/space-a/stop', { method: 'POST' })
    assert.equal(busyTasks.status, 409)
    assert.equal(busyTasks.json.ok, false)
    assert.equal(busyTasks.json.error.code, 'SPACE_BUSY')
    let listed = await h.call('/local/v1/spaces')
    let viewA = listed.json.value.spaces.find((view: any) => view.summary.id === 'space-a')
    assert.equal(viewA.summary.state, 'ready')
    assert.equal(viewA.summary.revision, savedRevision)
    assert.deepEqual(viewA.summary.disabledPlugins, savedPolicy)
    assert.equal(viewA.instance.running, true)
    assert.deepEqual(viewA.instance.activity, { activeTasks: 1, pendingApprovals: 0 })
    assert.ok(viewA.instance.retainReasons.includes('active-tasks'))
    assert.equal(h.host.counts.closes, 0)

    // 待审批保护。
    activity.set('space-a', { activeTasks: 0, pendingApprovals: 1 })
    const busyApprovals = await h.call('/local/v1/spaces/space-a/stop', { method: 'POST' })
    assert.equal(busyApprovals.status, 409)
    assert.equal(busyApprovals.json.ok, false)
    assert.equal(busyApprovals.json.error.code, 'SPACE_BUSY')
    listed = await h.call('/local/v1/spaces')
    viewA = listed.json.value.spaces.find((view: any) => view.summary.id === 'space-a')
    assert.equal(viewA.summary.state, 'ready')
    assert.equal(viewA.summary.revision, savedRevision)
    assert.deepEqual(viewA.summary.disabledPlugins, savedPolicy)
    assert.equal(viewA.instance.running, true)
    assert.deepEqual(viewA.instance.activity, { activeTasks: 0, pendingApprovals: 1 })
    assert.ok(viewA.instance.retainReasons.includes('pending-approvals'))
    assert.equal(h.host.counts.closes, 0)

    // busy 状态下非法策略返回 400 且不改原策略、修订或运行实例。
    const unknown = await h.call('/local/v1/spaces/space-a/plugin-policy', {
      method: 'POST',
      body: { disabledPlugins: ['no996-workbench-nope'] },
    })
    assert.equal(unknown.status, 400)
    assert.equal(unknown.json.ok, false)
    assert.equal(unknown.json.error.code, 'SPACE_INVALID_PLUGIN_POLICY')
    const nonString = await h.call('/local/v1/spaces/space-a/plugin-policy', {
      method: 'POST',
      body: { disabledPlugins: [42] },
    })
    assert.equal(nonString.status, 400)
    assert.equal(nonString.json.error.code, 'CONTROL_INVALID_INPUT')
    const extraField = await h.call('/local/v1/spaces/space-a/plugin-policy', {
      method: 'POST',
      body: { disabledPlugins: [], extra: true },
    })
    assert.equal(extraField.status, 400)
    assert.equal(extraField.json.error.code, 'CONTROL_INVALID_INPUT')
    listed = await h.call('/local/v1/spaces')
    viewA = listed.json.value.spaces.find((view: any) => view.summary.id === 'space-a')
    assert.equal(viewA.summary.revision, savedRevision)
    assert.deepEqual(viewA.summary.disabledPlugins, savedPolicy)
    assert.equal(viewA.instance.running, true)
    assert.deepEqual(viewA.instance.activity, { activeTasks: 0, pendingApprovals: 1 })
    disk = await readRegistry(h.root)
    const recordAfterInvalid = disk.spaces.find((item) => item.id === 'space-a')!
    assert.equal(recordAfterInvalid.state, 'ready')
    assert.equal(recordAfterInvalid.revision, savedRevision)
    assert.deepEqual(recordAfterInvalid.disabledPlugins, savedPolicy)
    assert.equal(h.host.counts.starts, 1)
    assert.equal(h.host.counts.closes, 0)

    // 任务与审批都清零后 stop 成功；保存的策略保留。
    activity.set('space-a', { activeTasks: 0, pendingApprovals: 0 })
    const stopped = await h.call('/local/v1/spaces/space-a/stop', { method: 'POST' })
    assert.equal(stopped.status, 200)
    assert.equal(stopped.json.ok, true)
    assert.equal(stopped.json.value.space.summary.state, 'stopped')
    assert.equal(stopped.json.value.space.instance.running, false)
    assert.equal(h.host.counts.closesBySpace['space-a'], 1)
    disk = await readRegistry(h.root)
    assert.equal(disk.spaces.find((item) => item.id === 'space-a')?.state, 'stopped')
    assert.deepEqual(disk.spaces.find((item) => item.id === 'space-a')?.disabledPlugins, savedPolicy)

    // 新的 start 请求带持久策略，运行态 summary 与磁盘一致。
    const restarted = await h.call('/local/v1/spaces/space-a/start', { method: 'POST' })
    assert.equal(restarted.status, 200)
    assert.equal(restarted.json.value.space.summary.state, 'ready')
    assert.equal(restarted.json.value.space.instance.running, true)
    assert.deepEqual(restarted.json.value.space.summary.disabledPlugins, savedPolicy)
    assert.equal(h.host.counts.startsBySpace['space-a'], 2)
    const restartedRequest = h.host.counts.requests.filter((request) => request.spaceId === 'space-a').at(-1)
    assert.deepEqual(restartedRequest?.disabledPlugins, savedPolicy)
    disk = await readRegistry(h.root)
    assert.deepEqual(disk.spaces.find((item) => item.id === 'space-a')?.disabledPlugins, savedPolicy)
    await assertNoTempOrLock(h.root)
  } finally {
    await h.close()
  }
})

test('concurrent plugin-policy update and explicit stop interleave without losing policy or leaving temp artifacts', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-policy-boundaries-'))
  const host = createFakeHost()
  const manager = createSpaceManager({
    rootDir: root,
    runtimeFactory: host.factory,
    idleTtlMs: 60_000,
  })
  const policies = CONCURRENT_POLICIES.slice(0, 8)
  try {
    value(await manager.create({ id: 'space-a', label: '甲' }))
    for (let index = 0; index < policies.length; index += 1) {
      const lease = value(await manager.acquire('space-a'))
      const startedRequest = host.counts.requests.filter((request) => request.spaceId === 'space-a').at(-1)
      if (index === 0) {
        assert.deepEqual(startedRequest?.disabledPlugins, [])
      } else {
        assert.deepEqual(startedRequest?.disabledPlugins, policies[index - 1], `round ${index} starts with previous persisted policy`)
      }
      assert.equal(value(await manager.get('space-a')).state, 'ready')

      const [policyOutcome, stopOutcome] = await Promise.allSettled([
        manager.updatePluginPolicy('space-a', { disabledPlugins: policies[index] }),
        manager.stop('space-a'),
      ])
      assert.equal(policyOutcome.status, 'fulfilled', `round ${index} policy promise rejected`)
      assert.equal(stopOutcome.status, 'fulfilled', `round ${index} stop promise rejected`)
      if (policyOutcome.status !== 'fulfilled' || stopOutcome.status !== 'fulfilled') {
        throw new Error('unreachable')
      }
      const updated = value(policyOutcome.value)
      const stopped = value(stopOutcome.value)
      assert.deepEqual(updated.disabledPlugins, policies[index], `round ${index} update result`)
      assert.equal(typeof updated.restartRequired, 'boolean')
      assert.equal(stopped.state, 'stopped', `round ${index} stop result`)

      const now = value(await manager.get('space-a'))
      assert.equal(now.state, 'stopped')
      assert.deepEqual([...now.disabledPlugins], policies[index])
      const listed = value(await manager.list())
      assert.deepEqual(listed.find((item) => item.id === 'space-a')?.disabledPlugins, policies[index])
      assert.equal(listed.find((item) => item.id === 'space-a')?.state, 'stopped')

      const disk = await readRegistry(root)
      const record = disk.spaces.find((item) => item.id === 'space-a')!
      assert.equal(record.state, 'stopped')
      assert.equal(record.revision, now.revision)
      assert.equal(record.revision, Math.max(updated.space.revision, stopped.revision))
      assert.deepEqual(record.disabledPlugins, policies[index])
      assert.deepEqual(record.disabledPlugins, canonicalize(record.disabledPlugins))
      assert.ok(ALLOWED_POLICIES.has(JSON.stringify(record.disabledPlugins)))

      assert.equal(host.counts.startsBySpace['space-a'], index + 1)
      assert.equal(host.counts.closesBySpace['space-a'], index + 1)
      assert.equal(value(await manager.inspect('space-a')).running, false)
      await lease.release()
    }
    await assertNoTempOrLock(root)
  } finally {
    await manager.shutdown().catch(() => undefined)
    await rm(root, { recursive: true, force: true })
  }
})
