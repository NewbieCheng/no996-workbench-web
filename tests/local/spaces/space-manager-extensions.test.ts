import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, rmdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  createSpaceManager,
  isValidSpaceLoopbackHost,
  nextLoopbackHost,
  spacePathsFor,
  spaceLoopbackCandidates,
} from '../../../server/spaces/index.ts'
import type { SpaceActivity, SpaceManager, SpaceManagerOptions, SpaceResult } from '../../../shared/space-contract.ts'
import { createFakeHost } from '../control/fake-host.ts'

function value<T>(result: SpaceResult<T>): T {
  assert.equal(result.ok, true, result.ok ? '' : `${result.error.code} ${result.error.message}`)
  return result.value
}

function code<T>(result: SpaceResult<T>): string {
  assert.equal(result.ok, false)
  return result.ok ? '' : result.error.code
}

async function until(check: () => boolean | Promise<boolean>, timeout = 2_000): Promise<void> {
  const deadline = Date.now() + timeout
  while (!(await check())) {
    if (Date.now() > deadline) throw new Error('condition timed out')
    await new Promise((done) => setTimeout(done, 8))
  }
}

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), 'no996-space-ext-'))
  try {
    await run(root)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

function makeManager(root: string, options: Partial<SpaceManagerOptions> = {}): { manager: SpaceManager; host: ReturnType<typeof createFakeHost>; activity: Map<string, SpaceActivity> } {
  const host = createFakeHost()
  const activity = new Map<string, SpaceActivity>()
  const manager = createSpaceManager({
    rootDir: root,
    runtimeFactory: host.factory,
    idleTtlMs: 25,
    activityProbe: (spaceId) => activity.get(spaceId) ?? { activeTasks: 0, pendingApprovals: 0 },
    ...options,
  })
  return { manager, host, activity }
}

test('default same-host mode uses 127.0.0.1 with independent ports; per-space-ip mode keeps stable distinct addresses', async () => {
  assert.equal(isValidSpaceLoopbackHost('127.0.0.1'), true, 'default same-host addresses are valid for space hosts')
  assert.equal(isValidSpaceLoopbackHost('127.0.0.2'), true)
  assert.equal(isValidSpaceLoopbackHost('127.12.34.56'), true)
  assert.equal(isValidSpaceLoopbackHost('127.0.0.255'), false)
  assert.equal(isValidSpaceLoopbackHost('127.0.0.0'), false)
  assert.equal(isValidSpaceLoopbackHost('10.0.0.2'), false)
  const candidates = spaceLoopbackCandidates()
  assert.equal(candidates.next().value, '127.0.0.2')
  assert.equal(candidates.next().value, '127.0.0.3')
  assert.equal(nextLoopbackHost(['127.0.0.2', '127.0.0.3']), '127.0.0.4')

  await withRoot(async (root) => {
    // 默认 same-host：真实联调下 127.0.0.1 控制面 → 127.0.0.1 官方 Host 仅换端口（authority），
    // 避免 127.0.0.1 → 127.0.0.2 的跨站导航被官方 Client 信任栅栏 403。
    const { manager, host } = makeManager(root, { idleTtlMs: 60_000 })
    try {
      const a = value(await manager.create({ id: 'space-a', label: '甲' }))
      const b = value(await manager.create({ id: 'space-b', label: '乙' }))
      const c = value(await manager.create({ id: 'space-c', label: '丙' }))
      assert.deepEqual([a.loopbackHost, b.loopbackHost, c.loopbackHost], ['127.0.0.1', '127.0.0.1', '127.0.0.1'])
      assert.equal(a.mounted, true)
      const lease = value(await manager.acquire('space-a'))
      const endpointA = value(await manager.inspect('space-a')).endpoint
      assert.equal(endpointA?.host, '127.0.0.1')
      assert.equal(host.counts.requests.at(-1)?.loopbackHost, '127.0.0.1')
      assert.equal(lease.space.loopbackHost, '127.0.0.1')
      const leaseB = value(await manager.acquire('space-b'))
      const endpointB = value(await manager.inspect('space-b')).endpoint
      assert.equal(endpointB?.host, '127.0.0.1')
      assert.notEqual(endpointA?.port, endpointB?.port, 'same host still yields different authority/origin via port')
      assert.notEqual(endpointA?.origin, endpointB?.origin)
      await leaseB.release()
      await lease.release()
      await manager.shutdown()
      // 注册表持久化同 host 模式，重启后所有空间仍为 127.0.0.1。
      const restartedHost = createFakeHost()
      const restarted = createSpaceManager({ rootDir: root, runtimeFactory: restartedHost.factory, idleTtlMs: 60_000 })
      try {
        const listed = value(await restarted.list())
        assert.deepEqual(listed.map((item) => item.loopbackHost), ['127.0.0.1', '127.0.0.1', '127.0.0.1'])
      } finally {
        await restarted.shutdown()
      }
    } finally {
      await manager.shutdown()
    }
  })

  // 显式 per-space-ip 实验模式（默认不用）：独占 127.0.0.2…，解除挂载不复用旧地址，重启稳定。
  await withRoot(async (root) => {
    const { manager, host } = makeManager(root, { idleTtlMs: 60_000, loopbackHostMode: 'per-space-ip' })
    try {
      const a = value(await manager.create({ id: 'space-a', label: '甲' }))
      const b = value(await manager.create({ id: 'space-b', label: '乙' }))
      const c = value(await manager.create({ id: 'space-c', label: '丙' }))
      assert.deepEqual([a.loopbackHost, b.loopbackHost, c.loopbackHost], ['127.0.0.2', '127.0.0.3', '127.0.0.4'])
      // 解除挂载的空间仍占用自己的 loopback host，后续新空间绝不复用旧 origin。
      value(await manager.unmount('space-c'))
      const d = value(await manager.create({ id: 'space-d', label: '丁' }))
      assert.equal(d.loopbackHost, '127.0.0.5')
      assert.equal(value(await manager.get('space-c')).loopbackHost, '127.0.0.4', 'unmounted space keeps its reserved host')
      const lease = value(await manager.acquire('space-a'))
      assert.equal(value(await manager.inspect('space-a')).endpoint?.host, '127.0.0.2')
      assert.equal(host.counts.requests.at(-1)?.loopbackHost, '127.0.0.2')
      await lease.release()
      await manager.shutdown()
      const restartedHost = createFakeHost()
      const restarted = createSpaceManager({
        rootDir: root,
        runtimeFactory: restartedHost.factory,
        idleTtlMs: 60_000,
        loopbackHostMode: 'per-space-ip',
      })
      try {
        const listed = value(await restarted.list())
        assert.deepEqual(listed.map((item) => item.loopbackHost), ['127.0.0.2', '127.0.0.3', '127.0.0.4', '127.0.0.5'])
        assert.equal(listed.find((item) => item.id === 'space-c')?.mounted, false)
      } finally {
        await restarted.shutdown()
      }
    } finally {
      await manager.shutdown()
    }
  })
})

test('unmount keeps data, protects the last mount, refuses running/leased instances and remount verifies directories and write lock', async () => {
  await withRoot(async (root) => {
    const { manager, host } = makeManager(root, { idleTtlMs: 20 })
    try {
      value(await manager.create({ id: 'space-a', label: '甲' }))
      value(await manager.create({ id: 'space-b', label: '乙' }))
      const pathsA = spacePathsFor(root, 'space-a')
      const marker = join(pathsA.workspace, 'keep-me.txt')
      await writeFile(marker, 'private project data')

      const unmounted = value(await manager.unmount('space-a'))
      assert.equal(unmounted.mounted, false)
      assert.equal(unmounted.state, 'stopped')
      assert.equal(existsSync(marker), true, 'unmount must not delete data')
      assert.equal(existsSync(pathsA.dshHome), true)
      assert.equal(code(await manager.acquire('space-a')), 'SPACE_NOT_MOUNTED')
      assert.equal(code(await manager.unmount('space-a')), 'SPACE_NOT_MOUNTED')
      assert.equal(code(await manager.unmount('space-b')), 'SPACE_LAST_MOUNT', 'last mounted space is protected')
      assert.equal(value(await manager.get('space-b')).mounted, true)

      // 重新挂载：不自动启动实例，数据仍在。
      const remounted = value(await manager.mount('space-a'))
      assert.equal(remounted.mounted, true)
      assert.equal(remounted.state, 'stopped')
      assert.equal(host.counts.starts, 0)
      assert.equal(await readFile(marker, 'utf8'), 'private project data')
      assert.equal(value(await manager.get('space-a')).mounted, true)

      const lease = value(await manager.acquire('space-a'))
      assert.equal(value(await manager.get('space-a')).state, 'ready')
      assert.equal(code(await manager.unmount('space-a')), 'SPACE_IN_USE')
      await lease.release()
      await until(async () => host.counts.closes === 1 && value(await manager.get('space-a')).state === 'stopped')
      assert.equal(value(await manager.unmount('space-a')).mounted, false)

      // 目录被删除：拒绝重新挂载，不创建新目录。
      await rm(pathsA.workspace, { recursive: true, force: true })
      assert.equal(code(await manager.mount('space-a')), 'SPACE_DIRECTORY_INVALID')
      assert.equal(existsSync(pathsA.workspace), false)
      // 目录位置被普通文件占据：同样拒绝。
      await writeFile(pathsA.workspace, 'not a directory')
      assert.equal(code(await manager.mount('space-a')), 'SPACE_DIRECTORY_INVALID')
      await rm(pathsA.workspace, { force: true })
      await rmdir(pathsA.workspace).catch(() => undefined)
      // 写锁仍活跃：拒绝重新挂载（核验写锁）。
      const lockPath = join(pathsA.spaceDir, '.runtime.lock')
      await writeFile(lockPath, JSON.stringify({ pid: process.pid, nonce: 'test-lock-nonce-0001', at: Date.now() }))
      await mkdir_workspace(pathsA.workspace)
      assert.equal(code(await manager.mount('space-a')), 'SPACE_LOCKED')
      await rm(lockPath, { force: true })
      assert.equal(value(await manager.mount('space-a')).mounted, true)
      assert.equal(host.counts.starts, 1, 'remount never auto-starts; only the earlier explicit acquire started an instance')
    } finally {
      await manager.shutdown()
    }
  })
})

async function mkdir_workspace(path: string): Promise<void> {
  const { mkdir } = await import('node:fs/promises')
  await mkdir(path, { recursive: true })
}

test('injected active tasks / pending approvals block auto-retire, stop and unmount; refresh reclaims after clearing', async () => {
  await withRoot(async (root) => {
    const { manager, host, activity } = makeManager(root, { idleTtlMs: 25 })
    try {
      value(await manager.create({ id: 'space-a', label: '甲' }))
      value(await manager.create({ id: 'space-b', label: '乙' }))

      // 活跃任务：最后租约释放后也不得自动回收，状态保持 ready。
      activity.set('space-a', { activeTasks: 1, pendingApprovals: 0 })
      const leaseA = value(await manager.acquire('space-a'))
      await leaseA.release()
      assert.equal(value(await manager.get('space-a')).state, 'ready')
      await new Promise((done) => setTimeout(done, 70))
      assert.equal(host.counts.closes, 0)
      const inspectBusy = value(await manager.inspect('space-a'))
      assert.equal(inspectBusy.running, true)
      assert.deepEqual(inspectBusy.activity, { activeTasks: 1, pendingApprovals: 0 })
      assert.ok(inspectBusy.retainReasons.includes('active-tasks'))
      assert.equal(code(await manager.stop('space-a')), 'SPACE_BUSY')
      assert.equal(code(await manager.unmount('space-a')), 'SPACE_BUSY')
      assert.equal(host.counts.closes, 0)
      assert.equal(value(await manager.inspect('space-a')).running, true)

      // 清除活动状态后要经 refresh 才重新进入回收计时，不自动误杀。
      activity.set('space-a', { activeTasks: 0, pendingApprovals: 0 })
      const refreshed = value(await manager.refresh('space-a'))
      assert.equal(refreshed.find((item) => item.id === 'space-a')?.state, 'draining')
      await until(async () => host.counts.closesBySpace['space-a'] === 1 && value(await manager.get('space-a')).state === 'stopped')

      // 待审批同理。
      activity.set('space-b', { activeTasks: 0, pendingApprovals: 1 })
      const leaseB = value(await manager.acquire('space-b'))
      await leaseB.release()
      await new Promise((done) => setTimeout(done, 70))
      assert.equal(host.counts.closesBySpace['space-b'] ?? 0, 0)
      assert.equal(code(await manager.stop('space-b')), 'SPACE_BUSY')
      assert.ok(value(await manager.inspect('space-b')).retainReasons.includes('pending-approvals'))
      activity.set('space-b', { activeTasks: 0, pendingApprovals: 0 })
      const stopped = value(await manager.stop('space-b'))
      assert.equal(stopped.state, 'stopped')
      assert.equal(host.counts.closesBySpace['space-b'], 1)
      assert.equal(value(await manager.inspect('space-b')).running, false)
    } finally {
      await manager.shutdown()
    }
  })
})

test('explicit stop closes a leased instance exactly once, is idempotent, and stale leases stay safe', async () => {
  await withRoot(async (root) => {
    const { manager, host } = makeManager(root, { idleTtlMs: 60_000 })
    try {
      value(await manager.create({ id: 'space-a', label: '甲' }))
      const lease = value(await manager.acquire('space-a'))
      const info = value(await manager.inspect('space-a'))
      assert.equal(info.running, true)
      assert.equal(info.starting, false)
      assert.equal(info.mounted, true)
      assert.equal(info.leaseCount, 1)
      assert.ok(info.retainReasons.includes('lease'))
      assert.equal(info.endpoint?.host, '127.0.0.1')
      assert.equal(typeof info.pid, 'number')
      assert.equal(typeof info.startedAt, 'string')
      // 脱敏：摘要与实例状态都不含磁盘路径/数据根。
      for (const payload of [info, value(await manager.list()), value(await manager.get('space-a'))]) {
        const text = JSON.stringify(payload)
        assert.equal(text.includes(root), false)
        assert.equal(text.includes('dsh-home'), false)
      }

      const stopped = value(await manager.stop('space-a'))
      assert.equal(stopped.state, 'stopped')
      assert.equal(host.counts.closes, 1)
      assert.equal(value(await manager.inspect('space-a')).running, false)
      assert.equal(value(await manager.inspect('space-a')).endpoint, null)
      // 旧租约释放不再关闭任何东西，也不会重复计数。
      await lease.release()
      assert.equal(host.counts.closes, 1)
      // 再次 stop 幂等。
      assert.equal(value(await manager.stop('space-a')).state, 'stopped')
      assert.equal(host.counts.closes, 1)
      // 停止后可重新启动新实例。
      const again = value(await manager.acquire('space-a'))
      assert.equal(again.space.state, 'ready')
      assert.equal(host.counts.startsBySpace['space-a'], 2)
      await again.release()
    } finally {
      await manager.shutdown()
    }
  })
})

test('stop during startup aborts the start, closes any late runtime and leaves clean stopped state', async () => {
  await withRoot(async (root) => {
    let release!: () => void
    const gate = new Promise<void>((done) => { release = done })
    const host = createFakeHost({ gate: () => gate })
    const manager = createSpaceManager({ rootDir: root, runtimeFactory: host.factory, idleTtlMs: 60_000 })
    try {
      value(await manager.create({ id: 'space-a', label: '甲' }))
      const acquiring = manager.acquire('space-a')
      await until(() => host.counts.starts === 1)
      const stopping = manager.stop('space-a')
      await until(() => host.counts.aborted === 1)
      release()
      const acquired = await acquiring
      assert.equal(code(acquired), 'SPACE_START_FAILED')
      const stopped = await stopping
      assert.equal(stopped.ok, true)
      if (stopped.ok) assert.equal(stopped.value.state, 'stopped')
      assert.equal(host.counts.closes, 1)
      assert.equal(host.counts.starts, 1)
      assert.equal(existsSync(join(spacePathsFor(root, 'space-a').spaceDir, '.runtime.lock')), false)
      // 之后仍可正常启动。
      const next = value(await manager.acquire('space-a'))
      assert.equal(next.space.state, 'ready')
      await next.release()
    } finally {
      await manager.shutdown()
    }
    assert.equal(host.counts.closes, 2)
  })
})

test('plugin policy defaults empty, migrates old registries, validates ids and persists atomically per space', async () => {
  await withRoot(async (root) => {
    const first = makeManager(root, { idleTtlMs: 60_000 })
    try {
      const a = value(await first.manager.create({ id: 'space-a', label: '甲' }))
      const b = value(await first.manager.create({ id: 'space-b', label: '乙' }))
      assert.deepEqual(a.disabledPlugins, [])
      assert.deepEqual(b.disabledPlugins, [])

      const updated = value(await first.manager.updatePluginPolicy('space-a', {
        disabledPlugins: ['no996-workbench-memory', '@no996/workbench-brand', 'no996-workbench-memory'],
      }))
      assert.deepEqual(updated.disabledPlugins, ['no996-workbench-brand', 'no996-workbench-memory'])
      assert.deepEqual(updated.space.disabledPlugins, ['no996-workbench-brand', 'no996-workbench-memory'])
      assert.equal(updated.restartRequired, false)
      assert.ok(updated.space.revision > a.revision)
      assert.deepEqual([...value(await first.manager.get('space-b')).disabledPlugins], [])

      // 相同策略幂等（revision 不变）；非法输入被拒绝且不改写已有策略。
      const revision = updated.space.revision
      const repeated = value(await first.manager.updatePluginPolicy('space-a', {
        disabledPlugins: ['@no996/workbench-brand', 'no996-workbench-memory'],
      }))
      assert.equal(repeated.restartRequired, false)
      assert.equal(repeated.space.revision, revision)
      for (const [input, expectedCode] of [
        [{ disabledPlugins: ['no996-workbench-not-real'] }, 'SPACE_INVALID_PLUGIN_POLICY'],
        [{ disabledPlugins: [7] }, 'SPACE_INVALID_PLUGIN_POLICY'],
        [{ disabledPlugins: 'no996-workbench-brand' }, 'SPACE_INVALID_PLUGIN_POLICY'],
        [{}, 'SPACE_INVALID_PLUGIN_POLICY'],
      ] as const) {
        const result = await first.manager.updatePluginPolicy('space-a', input as any)
        assert.equal(code(result), expectedCode, JSON.stringify(input))
      }
      assert.equal(code(await first.manager.updatePluginPolicy('space-missing', { disabledPlugins: [] })), 'SPACE_NOT_FOUND')
      assert.equal(code(await first.manager.updatePluginPolicy('../bad', { disabledPlugins: [] })), 'SPACE_INVALID_ID')
      const afterErrors = value(await first.manager.get('space-a'))
      assert.equal(afterErrors.revision, revision)
      assert.deepEqual(afterErrors.disabledPlugins, ['no996-workbench-brand', 'no996-workbench-memory'])

      const listed = value(await first.manager.list())
      assert.deepEqual(listed.find((item) => item.id === 'space-a')?.disabledPlugins, ['no996-workbench-brand', 'no996-workbench-memory'])
      assert.deepEqual(listed.find((item) => item.id === 'space-b')?.disabledPlugins, [])
    } finally {
      await first.manager.shutdown()
    }

    const registryPath = join(root, '.spaces-registry.json')
    const registry = JSON.parse(await readFile(registryPath, 'utf8')) as {
      version: number
      spaces: Array<Record<string, unknown> & { id: string; disabledPlugins?: string[] }>
    }
    assert.equal(registry.version, 1)
    assert.deepEqual(registry.spaces.find((item) => item.id === 'space-a')?.disabledPlugins, ['no996-workbench-brand', 'no996-workbench-memory'])
    assert.deepEqual(registry.spaces.find((item) => item.id === 'space-b')?.disabledPlugins, [])

    // 旧注册表（version 1、无 disabledPlugins 字段）仍可读：默认 []、默认全部启用。
    for (const item of registry.spaces) delete item.disabledPlugins
    await writeFile(registryPath, JSON.stringify(registry), 'utf8')
    const secondHost = createFakeHost()
    const second = createSpaceManager({ rootDir: root, runtimeFactory: secondHost.factory, idleTtlMs: 60_000 })
    try {
      const migrated = value(await second.list())
      assert.deepEqual(migrated.map((item) => [item.id, item.disabledPlugins]), [['space-a', []], ['space-b', []]])
      const leaseA = value(await second.acquire('space-a'))
      assert.deepEqual(secondHost.counts.requests.at(-1)?.disabledPlugins, [])
      await leaseA.release()
      value(await second.stop('space-a'))

      // 新策略持久化到磁盘，后续 manager 重启后可读并随下一次启动请求下发。
      value(await second.updatePluginPolicy('space-a', { disabledPlugins: ['no996-workbench-team-presets'] }))
    } finally {
      await second.shutdown()
    }
    const thirdHost = createFakeHost()
    const third = createSpaceManager({ rootDir: root, runtimeFactory: thirdHost.factory, idleTtlMs: 60_000 })
    try {
      assert.deepEqual(value(await third.get('space-a')).disabledPlugins, ['no996-workbench-team-presets'])
      const leaseA = value(await third.acquire('space-a'))
      assert.deepEqual(thirdHost.counts.requests.at(-1)?.disabledPlugins, ['no996-workbench-team-presets'])
      assert.equal(thirdHost.counts.requests.at(-1)?.label, '甲')
      await leaseA.release()
      value(await third.stop('space-a'))
    } finally {
      await third.shutdown()
    }

    // 损坏/非规范策略（未知 id、重复项）使注册表 fail-closed，不静默改写。
    const validText = await readFile(registryPath, 'utf8')
    const corrupted = JSON.parse(validText) as typeof registry
    corrupted.spaces.find((item) => item.id === 'space-a')!.disabledPlugins = ['no996-workbench-unknown']
    const corruptedText = JSON.stringify(corrupted)
    await writeFile(registryPath, corruptedText, 'utf8')
    const broken = createSpaceManager({ rootDir: root, runtimeFactory: createFakeHost().factory })
    try {
      assert.equal(code(await broken.list()), 'SPACE_REGISTRY_FAILED')
      assert.equal(await readFile(registryPath, 'utf8'), corruptedText)
    } finally {
      await broken.shutdown()
    }
    const duplicate = JSON.parse(validText) as typeof registry
    duplicate.spaces.find((item) => item.id === 'space-a')!.disabledPlugins = ['no996-workbench-memory', 'no996-workbench-memory']
    await writeFile(registryPath, JSON.stringify(duplicate), 'utf8')
    const brokenDuplicate = createSpaceManager({ rootDir: root, runtimeFactory: createFakeHost().factory })
    try {
      assert.equal(code(await brokenDuplicate.list()), 'SPACE_REGISTRY_FAILED')
    } finally {
      await brokenDuplicate.shutdown()
    }
    await writeFile(registryPath, validText, 'utf8')
  })
})

test('plugin policy update while running reports restartRequired, never hot-restarts, and next start uses new policy', async () => {
  await withRoot(async (root) => {
    const { manager, host } = makeManager(root, { idleTtlMs: 60_000 })
    try {
      value(await manager.create({ id: 'space-a', label: '甲' }))
      const lease = value(await manager.acquire('space-a'))
      assert.equal(host.counts.startsBySpace['space-a'], 1)
      assert.deepEqual(host.counts.requests.at(-1)?.disabledPlugins, [])

      const runningUpdate = value(await manager.updatePluginPolicy('space-a', {
        disabledPlugins: ['no996-workbench-memory', 'no996-workbench-brand'],
      }))
      assert.equal(runningUpdate.restartRequired, true)
      assert.deepEqual(runningUpdate.disabledPlugins, ['no996-workbench-brand', 'no996-workbench-memory'])
      // 运行中的实例不被关闭/重启/热卸载；仍可继续使用原租约。
      assert.equal(host.counts.startsBySpace['space-a'], 1)
      assert.equal(host.counts.closesBySpace['space-a'] ?? 0, 0)
      assert.equal(value(await manager.inspect('space-a')).running, true)

      const sameAgain = value(await manager.updatePluginPolicy('space-a', {
        disabledPlugins: ['no996-workbench-brand', 'no996-workbench-memory'],
      }))
      assert.equal(sameAgain.restartRequired, false)
      assert.equal(host.counts.starts, 1)
      assert.equal(host.counts.closes, 0)
      await lease.release()

      // stop 再 acquire：新实例请求携带新策略；停止状态下修改返回 restartRequired=false。
      value(await manager.stop('space-a'))
      assert.equal(host.counts.closesBySpace['space-a'], 1)
      const stoppedUpdate = value(await manager.updatePluginPolicy('space-a', {
        disabledPlugins: ['no996-workbench-knowledge'],
      }))
      assert.equal(stoppedUpdate.restartRequired, false)
      const next = value(await manager.acquire('space-a'))
      assert.equal(host.counts.startsBySpace['space-a'], 2)
      assert.deepEqual(host.counts.requests.at(-1)?.disabledPlugins, ['no996-workbench-knowledge'])
      await next.release()
    } finally {
      await manager.shutdown()
    }
  })
})
