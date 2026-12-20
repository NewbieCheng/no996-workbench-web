import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createSpaceManager } from '../../../server/spaces/index.ts'
import { createSpaceControlPlane, type SpaceControlPlane } from '../../../server/control/index.ts'
import type {
  ControlResult,
  SpaceActivity,
  SpaceManager,
  SpaceWindowView,
} from '../../../shared/space-contract.ts'
import { createFakeHost, createFakeLauncher, type FakeHostOptions, type FakeLauncher } from './fake-host.ts'

function value<T>(result: ControlResult<T>): T {
  assert.equal(result.ok, true, result.ok === false ? `${result.error.code} ${result.error.message}` : '')
  return (result as { ok: true; value: T }).value
}

function errorOf<T>(result: ControlResult<T>): { code: string; message: string } {
  assert.equal(result.ok, false)
  return (result as { ok: false; error: { code: string; message: string } }).error
}

interface Harness {
  root: string
  manager: SpaceManager
  host: ReturnType<typeof createFakeHost>
  fakeLauncher: FakeLauncher
  plane: SpaceControlPlane
  activity: Map<string, SpaceActivity>
  close(): Promise<void>
}

async function makeHarness(options: {
  host?: FakeHostOptions
  activity?: Map<string, SpaceActivity>
  launcher?: FakeLauncher | false
  idleTtlMs?: number
} = {}): Promise<Harness> {
  const root = await mkdtemp(join(tmpdir(), 'no996-control-plane-'))
  const host = createFakeHost(options.host)
  const activity = options.activity ?? new Map<string, SpaceActivity>()
  const manager = createSpaceManager({
    rootDir: root,
    runtimeFactory: host.factory,
    idleTtlMs: options.idleTtlMs ?? 60_000,
    activityProbe: (spaceId) => activity.get(spaceId) ?? { activeTasks: 0, pendingApprovals: 0 },
  })
  const fakeLauncher = options.launcher === false ? createFakeLauncher() : options.launcher ?? createFakeLauncher()
  const plane = createSpaceControlPlane(
    options.launcher === false
      ? { manager }
      : { manager, launcher: fakeLauncher.launcher },
  )
  return {
    root,
    manager,
    host,
    fakeLauncher,
    plane,
    activity,
    async close() {
      await plane.dispose().catch(() => undefined)
      await manager.shutdown().catch(() => undefined)
      await rm(root, { recursive: true, force: true })
    },
  }
}

async function until(check: () => boolean | Promise<boolean>, timeout = 2_000): Promise<void> {
  const deadline = Date.now() + timeout
  while (!(await check())) {
    if (Date.now() > deadline) throw new Error('condition timed out')
    await new Promise((done) => setTimeout(done, 8))
  }
}

test('two windows bind independently; same-space activation merges startup; views stay redacted', async () => {
  const h = await makeHarness()
  try {
    value(await h.plane.createSpace({ id: 'space-a', label: '甲' }))
    value(await h.plane.createSpace({ id: 'space-b', label: '乙' }))
    value(await h.plane.registerWindow({ windowId: 'window-alpha' }))
    value(await h.plane.registerWindow({ windowId: 'window-beta' }))

    const alphaA = value(await h.plane.activate({
      spaceId: 'space-a', windowId: 'window-alpha', expectedEpoch: 0, workspaceRef: 'ws-a', sessionId: 'sess-a',
    }))
    assert.equal(alphaA.window.epoch, 1)
    assert.equal(alphaA.binding.epoch, 1)
    assert.equal(alphaA.binding.workspaceRef, 'ws-a')
    assert.equal(alphaA.binding.sessionId, 'sess-a')
    assert.equal(alphaA.window.status, 'bound')
    assert.equal(alphaA.window.active?.spaceId, 'space-a')
    const infoA = value(await h.manager.inspect('space-a'))
    assert.equal(infoA.running, true)
    assert.ok(infoA.endpoint !== null)
    assert.equal(new URL(alphaA.entry.url).origin, infoA.endpoint!.origin)
    assert.equal(alphaA.entry.url.includes('launcher-secret-space-a-window-alpha-1'), true)
    assert.equal(h.host.counts.startsBySpace['space-a'], 1)

    // 第二个窗口绑定同一空间：合并启动，各自 epoch 独立；A 仍只启动一次。
    const betaA = value(await h.plane.activate({ spaceId: 'space-a', windowId: 'window-beta', expectedEpoch: 0 }))
    assert.equal(betaA.window.epoch, 1)
    assert.equal(h.host.counts.startsBySpace['space-a'], 1)
    assert.equal(value(await h.manager.inspect('space-a')).leaseCount, 2)

    // beta 从 A 切到 B：A 绑定保留，B 启动；alpha 的 A 绑定不受影响，没有全局 currentSpace。
    const betaB = value(await h.plane.activate({
      spaceId: 'space-b', windowId: 'window-beta', expectedEpoch: 1, workspaceRef: 'ws-b', sessionId: 'sess-b',
    }))
    assert.equal(betaB.window.epoch, 2)
    assert.equal(betaB.window.active?.spaceId, 'space-b')
    assert.deepEqual(betaB.window.retained.map((item) => [item.spaceId, item.epoch]), [['space-a', 1]])
    assert.equal(h.host.counts.starts, 2)
    assert.equal(h.host.counts.closes, 0)
    const alphaWindow = value(await h.plane.getWindow('window-alpha'))
    assert.equal(alphaWindow.window.active?.spaceId, 'space-a')
    assert.equal(alphaWindow.window.epoch, 1)

    const listed = value(await h.plane.listSpaces())
    const viewA = listed.spaces.find((item) => item.summary.id === 'space-a')!
    const viewB = listed.spaces.find((item) => item.summary.id === 'space-b')!
    assert.deepEqual(
      viewA.windows.map((item) => [item.windowId, item.status, item.epoch]),
      [['window-alpha', 'active', 1], ['window-beta', 'retained', 1]],
    )
    assert.deepEqual(viewB.windows.map((item) => [item.windowId, item.status, item.epoch]), [['window-beta', 'active', 2]])
    assert.equal(value(await h.manager.inspect('space-a')).leaseCount, 2, 'retained binding keeps its lease')

    // 脱敏：摘要/列表不含入口 URL/token/磁盘路径；注册表同样不含凭据。
    const listText = JSON.stringify(listed)
    assert.equal(listText.includes('launcher-secret'), false)
    assert.equal(listText.includes('token='), false)
    assert.equal(listText.includes('#bootstrap'), false)
    assert.equal(listText.includes(h.root), false)
    assert.equal(listText.includes('dsh-home'), false)
    const registry = await readFile(join(h.root, '.spaces-registry.json'), 'utf8')
    assert.equal(registry.includes('launcher-secret'), false)
    assert.equal(registry.includes('token='), false)
    assert.equal(registry.includes(h.root), false)
  } finally {
    await h.close()
  }
})

test('A→B→A reuses the same instance and retained binding with a new epoch; stale epoch operations are rejected', async () => {
  const h = await makeHarness()
  try {
    value(await h.plane.createSpace({ id: 'space-a', label: '甲' }))
    value(await h.plane.createSpace({ id: 'space-b', label: '乙' }))
    value(await h.plane.registerWindow({ windowId: 'window-one' }))
    const first = value(await h.plane.activate({
      spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 0, workspaceRef: 'ws-a', sessionId: 'sess-a',
    }))
    const originalA = first.binding
    await new Promise((done) => setTimeout(done, 5))

    const switched = value(await h.plane.activate({
      spaceId: 'space-b', windowId: 'window-one', expectedEpoch: 1, workspaceRef: 'ws-b', sessionId: 'sess-b',
    }))
    assert.equal(switched.window.epoch, 2)
    assert.equal(switched.binding.epoch, 2)
    assert.equal(h.host.counts.startsBySpace['space-a'], 1)
    assert.equal(h.host.counts.startsBySpace['space-b'], 1)

    // 旧 epoch 的激活与引用更新都被拒绝，且不产生副作用。
    const staleActivate = await h.plane.activate({ spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 1 })
    assert.equal(errorOf(staleActivate).code, 'CONTROL_STALE_EPOCH')
    if (staleActivate.ok === false) assert.equal(staleActivate.window?.epoch, 2)
    assert.equal(errorOf(await h.plane.updateBinding('window-one', { epoch: 1, sessionId: 'late' })).code, 'CONTROL_STALE_EPOCH')
    assert.equal(h.host.counts.starts, 2)
    assert.equal(h.host.counts.closes, 0)

    const updated = value(await h.plane.updateBinding('window-one', { epoch: 2, sessionId: 'sess-b2' }))
    assert.equal(updated.binding.workspaceRef, 'ws-b')
    assert.equal(updated.binding.sessionId, 'sess-b2')

    // 回到 A：同一实例（不重启、不关闭），保留原 workspaceRef/sessionId/boundAt，获得新 epoch 3。
    const back = value(await h.plane.activate({ spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 2 }))
    assert.equal(back.window.epoch, 3)
    assert.equal(back.binding.epoch, 3)
    assert.equal(back.binding.spaceId, 'space-a')
    assert.equal(back.binding.workspaceRef, 'ws-a')
    assert.equal(back.binding.sessionId, 'sess-a')
    assert.equal(back.binding.boundAt, originalA.boundAt)
    assert.equal(h.host.counts.startsBySpace['space-a'], 1, 'A instance is reused, not restarted')
    assert.equal(h.host.counts.startsBySpace['space-b'], 1)
    assert.equal(h.host.counts.closes, 0)
    assert.equal(value(await h.manager.inspect('space-b')).running, true, 'B stays running in background')
    assert.deepEqual(back.window.retained.map((item) => [item.spaceId, item.epoch, item.sessionId]), [['space-b', 2, 'sess-b2']])
    const originA = value(await h.manager.inspect('space-a')).endpoint!.origin
    assert.equal(new URL(back.entry.url).origin, originA)

    // 回到 A 后，A 的旧 epoch 1、B 的 epoch 2 都失效。
    assert.equal(errorOf(await h.plane.updateBinding('window-one', { epoch: 1, sessionId: 'stale-a' })).code, 'CONTROL_STALE_EPOCH')
    assert.equal(errorOf(await h.plane.updateBinding('window-one', { epoch: 2, sessionId: 'stale-b' })).code, 'CONTROL_STALE_EPOCH')
    assert.equal(errorOf(await h.plane.activate({ spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 2 })).code, 'CONTROL_STALE_EPOCH')
    const refreshed = value(await h.plane.updateBinding('window-one', { epoch: 3, sessionId: 'sess-a2' }))
    assert.equal(refreshed.binding.sessionId, 'sess-a2')

    // 对当前活动目标重复激活幂等：不递增 epoch、不重启，只重签入口。
    const idempotent = value(await h.plane.activate({ spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 3 }))
    assert.equal(idempotent.window.epoch, 3)
    assert.equal(idempotent.binding.epoch, 3)
    assert.equal(idempotent.binding.sessionId, 'sess-a2')
    assert.equal(h.host.counts.startsBySpace['space-a'], 1)

    const listed = value(await h.plane.listSpaces())
    const viewA = listed.spaces.find((item) => item.summary.id === 'space-a')!
    const viewB = listed.spaces.find((item) => item.summary.id === 'space-b')!
    assert.deepEqual(viewA.windows.map((item) => [item.windowId, item.status, item.epoch]), [['window-one', 'active', 3]])
    assert.deepEqual(viewB.windows.map((item) => [item.windowId, item.status, item.epoch]), [['window-one', 'retained', 2]])
  } finally {
    await h.close()
  }
})

test('B start failure returns the window to safe selection while A stays running and can be explicitly reconnected', async () => {
  const h = await makeHarness({ host: { failSpaceIds: ['space-b'] } })
  try {
    value(await h.plane.createSpace({ id: 'space-a', label: '甲' }))
    value(await h.plane.createSpace({ id: 'space-b', label: '乙' }))
    value(await h.plane.registerWindow({ windowId: 'window-one' }))
    value(await h.plane.activate({
      spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 0, workspaceRef: 'ws-a', sessionId: 'sess-a',
    }))

    const failed = await h.plane.activate({
      spaceId: 'space-b', windowId: 'window-one', expectedEpoch: 1, workspaceRef: 'ws-b',
    })
    const error = errorOf(failed)
    assert.equal(error.code, 'SPACE_START_FAILED')
    assert.equal(error.message.includes('secret'), false, 'startup errors must not leak private paths')
    const window = (failed as { window?: SpaceWindowView }).window
    assert.ok(window !== undefined)
    assert.equal(window.status, 'safe-selection')
    assert.equal(window.active, null)
    assert.equal(window.epoch, 2)
    assert.equal(window.lastError?.code, 'SPACE_START_FAILED')
    assert.equal(window.lastError?.message.includes('secret'), false)
    assert.deepEqual(
      window.retained.map((item) => [item.spaceId, item.epoch, item.workspaceRef, item.sessionId]),
      [['space-a', 1, 'ws-a', 'sess-a']],
    )
    // A 没有被回收或重启，仍保持同一实例；B 的失败不触碰 A。
    assert.equal(h.host.counts.startsBySpace['space-a'], 1)
    assert.equal(h.host.counts.closesBySpace['space-a'] ?? 0, 0)
    assert.equal(value(await h.manager.inspect('space-a')).running, true)
    assert.equal(value(await h.manager.inspect('space-a')).leaseCount, 1)

    const fetched = value(await h.plane.getWindow('window-one'))
    assert.equal(fetched.window.status, 'safe-selection')

    // 显式重连 A：复用保留绑定与实例，epoch 3；B 没有被保留为绑定。
    const reconnected = value(await h.plane.activate({ spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 2 }))
    assert.equal(reconnected.window.epoch, 3)
    assert.equal(reconnected.window.status, 'bound')
    assert.equal(reconnected.binding.workspaceRef, 'ws-a')
    assert.equal(reconnected.binding.sessionId, 'sess-a')
    assert.equal(reconnected.window.retained.length, 0)
    assert.equal(h.host.counts.startsBySpace['space-a'], 1)
    assert.equal(h.host.counts.closes, 0)
  } finally {
    await h.close()
  }
})

test('explicit stop refuses busy spaces, preserves bindings on refusal, then closes once and returns windows to safe selection', async () => {
  const activity = new Map<string, SpaceActivity>()
  const h = await makeHarness({ activity })
  try {
    value(await h.plane.createSpace({ id: 'space-a', label: '甲' }))
    value(await h.plane.registerWindow({ windowId: 'window-one' }))
    value(await h.plane.activate({ spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 0 }))

    // 显式 start 只是加 pin 租约，不重复启动。
    const started1 = value(await h.plane.startSpace('space-a'))
    const started2 = value(await h.plane.startSpace('space-a'))
    assert.equal(h.host.counts.startsBySpace['space-a'], 1)
    assert.equal(started1.space.instance.running, true)
    assert.equal(started2.space.instance.running, true)
    assert.equal(value(await h.manager.inspect('space-a')).leaseCount, 2)

    activity.set('space-a', { activeTasks: 1, pendingApprovals: 0 })
    const busy = await h.plane.stopSpace('space-a')
    assert.equal(errorOf(busy).code, 'SPACE_BUSY')
    assert.equal(value(await h.manager.inspect('space-a')).running, true)
    assert.equal(h.host.counts.closes, 0)
    assert.equal(value(await h.plane.getWindow('window-one')).window.active?.spaceId, 'space-a')
    const busyView = value(await h.plane.listSpaces()).spaces.find((item) => item.summary.id === 'space-a')!
    assert.equal(busyView.instance.activity.activeTasks, 1)
    assert.ok(busyView.instance.retainReasons.includes('active-tasks'))

    activity.set('space-a', { activeTasks: 0, pendingApprovals: 0 })
    const stopped = value(await h.plane.stopSpace('space-a'))
    assert.equal(stopped.space.summary.state, 'stopped')
    assert.equal(stopped.space.instance.running, false)
    assert.equal(h.host.counts.closesBySpace['space-a'], 1)
    const detached = value(await h.plane.getWindow('window-one')).window
    assert.equal(detached.status, 'safe-selection')
    assert.equal(detached.active, null)
    assert.equal(detached.epoch, 2, 'stop increments epoch so old page operations are stale')
    assert.equal(detached.lastError?.code, 'SPACE_STOPPED')
    assert.equal(detached.retained.length, 0)
    assert.equal(value(await h.plane.getWindow('window-one')).window.retained.length, 0)

    // 幂等 stop，不重复关闭。
    assert.equal(value(await h.plane.stopSpace('space-a')).space.summary.state, 'stopped')
    assert.equal(h.host.counts.closesBySpace['space-a'], 1)

    // 停止后重新激活从安全选择页启动新实例；旧 epoch 2 之前的状态都不可复用。
    assert.equal(errorOf(await h.plane.activate({ spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 1 })).code, 'CONTROL_STALE_EPOCH')
    const reentered = value(await h.plane.activate({ spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 2 }))
    assert.equal(reentered.window.epoch, 3)
    assert.equal(h.host.counts.startsBySpace['space-a'], 2)
  } finally {
    await h.close()
  }
})

test('unmount/remount through the plane protects the last mount, requires stopping bound spaces and never auto-starts', async () => {
  const h = await makeHarness()
  try {
    value(await h.plane.createSpace({ id: 'space-a', label: '甲' }))
    value(await h.plane.createSpace({ id: 'space-b', label: '乙' }))
    value(await h.plane.registerWindow({ windowId: 'window-one' }))
    value(await h.plane.activate({ spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 0 }))
    assert.equal(value(await h.plane.startSpace('space-b')).space.instance.running, true)

    // 有活动绑定/租约的空间不能解除挂载；有 pin 的 B 也不能。
    assert.equal(errorOf(await h.plane.unmountSpace('space-a')).code, 'SPACE_IN_USE')
    assert.equal(errorOf(await h.plane.unmountSpace('space-b')).code, 'SPACE_IN_USE')
    value(await h.plane.stopSpace('space-b'))
    const unmountedB = value(await h.plane.unmountSpace('space-b'))
    assert.equal(unmountedB.space.summary.mounted, false)
    assert.equal(unmountedB.space.summary.state, 'stopped')
    assert.equal(unmountedB.space.instance.running, false)
    assert.equal(h.host.counts.closesBySpace['space-b'], 1)

    // 解除挂载后不能启动或激活，也不改变已有窗口的绑定。
    assert.equal(errorOf(await h.plane.startSpace('space-b')).code, 'SPACE_NOT_MOUNTED')
    const beforeWindow = value(await h.plane.getWindow('window-one')).window
    assert.equal(errorOf(await h.plane.activate({ spaceId: 'space-b', windowId: 'window-one', expectedEpoch: beforeWindow.epoch })).code, 'SPACE_NOT_MOUNTED')
    assert.deepEqual(value(await h.plane.getWindow('window-one')).window, beforeWindow)

    // 重新挂载不自动启动；之后才能 start/activate。
    const remounted = value(await h.plane.mountSpace('space-b'))
    assert.equal(remounted.space.summary.mounted, true)
    assert.equal(remounted.space.instance.running, false)
    assert.equal(h.host.counts.startsBySpace['space-b'], 1, 'remount does not start the host')
    assert.equal(value(await h.plane.startSpace('space-b')).space.instance.running, true)
    assert.equal(h.host.counts.startsBySpace['space-b'], 2)
    value(await h.plane.stopSpace('space-b'))

    // 只剩一个挂载空间时不能解除挂载：先停 A，解除空闲的 B，此时仅 A 挂载。
    value(await h.plane.stopSpace('space-a'))
    value(await h.plane.unmountSpace('space-b'))
    assert.equal(errorOf(await h.plane.unmountSpace('space-a')).code, 'SPACE_LAST_MOUNT')
    // 重新挂载 B 后 A 不再是最后一个，可以解除挂载；A 目录数据仍保留。
    value(await h.plane.mountSpace('space-b'))
    const unmountedA = value(await h.plane.unmountSpace('space-a'))
    assert.equal(unmountedA.space.summary.mounted, false)
    const listed = value(await h.plane.listSpaces()).spaces
    assert.deepEqual(listed.map((item) => [item.summary.id, item.summary.mounted]), [['space-a', false], ['space-b', true]])
  } finally {
    await h.close()
  }
})

test('concurrent activations merge same-space startup and serialize per-window epoch changes', async () => {
  const h = await makeHarness({ host: { startDelayMs: 25 } })
  try {
    value(await h.plane.createSpace({ id: 'space-a', label: '甲' }))
    value(await h.plane.createSpace({ id: 'space-b', label: '乙' }))
    value(await h.plane.registerWindow({ windowId: 'window-one' }))
    value(await h.plane.registerWindow({ windowId: 'window-two' }))

    // 两个窗口同时激活同一空间：单飞启动，两个窗口都成功。
    const [one, two] = await Promise.all([
      h.plane.activate({ spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 0 }),
      h.plane.activate({ spaceId: 'space-a', windowId: 'window-two', expectedEpoch: 0 }),
    ])
    assert.equal(value(one).binding.epoch, 1)
    assert.equal(value(two).binding.epoch, 1)
    assert.equal(h.host.counts.startsBySpace['space-a'], 1)
    assert.equal(value(await h.manager.inspect('space-a')).leaseCount, 2)

    // 同一窗口用同一 expectedEpoch 并发切换：只有一个成功，另一个因 epoch 已变被拒绝。
    const results = await Promise.all([
      h.plane.activate({ spaceId: 'space-b', windowId: 'window-one', expectedEpoch: 1 }),
      h.plane.activate({ spaceId: 'space-b', windowId: 'window-one', expectedEpoch: 1 }),
    ])
    const successes = results.filter((item) => item.ok)
    const failures = results.filter((item) => !item.ok)
    assert.equal(successes.length, 1)
    assert.equal(failures.length, 1)
    assert.equal(errorOf(failures[0]).code, 'CONTROL_STALE_EPOCH')
    assert.equal(value(await h.plane.getWindow('window-one')).window.epoch, 2)
    assert.equal(h.host.counts.startsBySpace['space-b'], 1)
    assert.equal(h.host.counts.startsBySpace['space-a'], 1)
    assert.equal(h.host.counts.closes, 0)
  } finally {
    await h.close()
  }
})

test('invalid inputs are rejected, entry URLs must stay on the target space origin, and manager.issueEntry works without an injected launcher', async () => {
  const h = await makeHarness()
  try {
    value(await h.plane.createSpace({ id: 'space-a', label: '甲' }))
    value(await h.plane.registerWindow({ windowId: 'window-one' }))
    assert.equal(errorOf(await h.plane.registerWindow({ windowId: 'bad id!' })).code, 'CONTROL_INVALID_INPUT')
    assert.equal(errorOf(await h.plane.getWindow('missing-window')).code, 'CONTROL_WINDOW_NOT_FOUND')
    assert.equal(errorOf(await h.plane.activate({ spaceId: 'space-a', windowId: 'missing-window', expectedEpoch: 0 })).code, 'CONTROL_WINDOW_NOT_FOUND')
    assert.equal(errorOf(await h.plane.activate({ spaceId: 'space-a', windowId: 'window-one', expectedEpoch: -1 })).code, 'CONTROL_INVALID_INPUT')
    assert.equal(errorOf(await h.plane.createSpace({ id: 'space-a', label: '重复' })).code, 'SPACE_ALREADY_EXISTS')
    assert.equal(errorOf(await h.plane.activate({ spaceId: 'space-missing', windowId: 'window-one', expectedEpoch: 0 })).code, 'SPACE_NOT_FOUND')
    // 校验失败不改变窗口状态，也不启动实例。
    assert.equal(value(await h.plane.getWindow('window-one')).window.epoch, 0)
    assert.equal(h.host.counts.starts, 0)
  } finally {
    await h.close()
  }

  // 注入 launcher 返回的错误 origin 入口必须被拒绝并回安全选择页。
  const evilLauncher = createFakeLauncher({ makeUrl: (request) => `http://127.0.0.1:1/evil?token=launcher-secret-${request.spaceId}` })
  const bad = await makeHarness({ launcher: evilLauncher })
  try {
    value(await bad.plane.createSpace({ id: 'space-a', label: '甲' }))
    value(await bad.plane.registerWindow({ windowId: 'window-one' }))
    const failed = await bad.plane.activate({ spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 0 })
    assert.equal(errorOf(failed).code, 'CONTROL_ENTRY_FAILED')
    if (failed.ok === false) {
      assert.equal(failed.window?.status, 'safe-selection')
      assert.equal(failed.window?.active, null)
      assert.equal(failed.window?.epoch, 1)
    }
    assert.equal(JSON.stringify(failed).includes('launcher-secret'), false, 'entry URL must not be reflected in errors')
    assert.equal(value(await bad.plane.listSpaces()).spaces[0].windows.length, 0)
  } finally {
    await bad.close()
  }

  // 不注入 launcher：控制面走 SpaceManager.issueEntry → 运行实例的 issueEntry（native adapter 同形）。
  const fallback = await makeHarness({ launcher: false })
  try {
    value(await fallback.plane.createSpace({ id: 'space-a', label: '甲' }))
    value(await fallback.plane.registerWindow({ windowId: 'window-one' }))
    const result = value(await fallback.plane.activate({ spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 0 }))
    assert.equal(result.entry.url.includes('token=instance-secret-space-a-window-one-1'), true)
    const listed = JSON.stringify(value(await fallback.plane.listSpaces()))
    assert.equal(listed.includes('instance-secret'), false)
    assert.equal(listed.includes('token='), false)
  } finally {
    await fallback.close()
  }
})

test('retained binding whose runtime disappeared is dropped cleanly and re-acquired; dispose releases all plane leases', async () => {
  const h = await makeHarness({ idleTtlMs: 30 })
  try {
    value(await h.plane.createSpace({ id: 'space-a', label: '甲' }))
    value(await h.plane.createSpace({ id: 'space-b', label: '乙' }))
    value(await h.plane.registerWindow({ windowId: 'window-one' }))
    value(await h.plane.activate({ spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 0 }))
    value(await h.plane.activate({ spaceId: 'space-b', windowId: 'window-one', expectedEpoch: 1 }))

    // 模拟 A 的实例在保留期间被外部停止（不是经过控制面 stop，窗口仍保留 A 绑定）。
    await h.manager.stop('space-a')
    assert.equal(value(await h.manager.inspect('space-a')).running, false)
    const back = value(await h.plane.activate({ spaceId: 'space-a', windowId: 'window-one', expectedEpoch: 2 }))
    assert.equal(back.window.epoch, 3)
    assert.equal(back.binding.spaceId, 'space-a')
    assert.equal(h.host.counts.startsBySpace['space-a'], 2, 'expired retained instance is restarted')
    assert.equal(h.host.counts.startsBySpace['space-b'], 1)
    assert.equal(value(await h.manager.inspect('space-a')).running, true)

    // dispose 释放控制面持有的 active/retained/pin 租约（不调用 manager.shutdown）。
    await h.plane.dispose()
    // A 被外部 stop 关过一次；dispose 后新 A 与 B 各因无租约闲置被 manager 回收，共 3 次。
    await until(async () => h.host.counts.closes === 3)
    assert.equal(value(await h.manager.inspect('space-a')).running, false)
    assert.equal(value(await h.manager.inspect('space-b')).running, false)
    assert.equal(value(await h.manager.list()).length, 2, 'manager is still alive after plane.dispose')
  } finally {
    await h.close()
  }
})

test('plugin policy updates are per-space, atomic, return restartRequired while running, and feed the next start request', async () => {
  const h = await makeHarness()
  try {
    const createdA = value(await h.plane.createSpace({ id: 'space-a', label: '甲' }))
    const createdB = value(await h.plane.createSpace({ id: 'space-b', label: '乙' }))
    assert.deepEqual(createdA.space.summary.disabledPlugins, [])
    assert.deepEqual(createdB.space.summary.disabledPlugins, [])
    value(await h.plane.registerWindow({ windowId: 'window-alpha' }))
    value(await h.plane.activate({ spaceId: 'space-a', windowId: 'window-alpha', expectedEpoch: 0 }))
    assert.equal(h.host.counts.startsBySpace['space-a'], 1)

    // 规范化别名/重复项；运行中更新返回 restartRequired=true 且不热重启。
    const updated = value(await h.plane.updatePluginPolicy('space-a', {
      disabledPlugins: ['no996-workbench-memory', '@no996/workbench-brand', 'no996-workbench-memory'],
    }))
    assert.deepEqual([...updated.disabledPlugins], ['no996-workbench-brand', 'no996-workbench-memory'])
    assert.deepEqual([...updated.space.summary.disabledPlugins], ['no996-workbench-brand', 'no996-workbench-memory'])
    assert.equal(updated.restartRequired, true)
    assert.equal(h.host.counts.startsBySpace['space-a'], 1)
    assert.equal(h.host.counts.closesBySpace['space-a'] ?? 0, 0)

    // 相同策略幂等：不再要求重启，revision 不变。
    const revisionAfterFirst = updated.space.summary.revision
    const repeated = value(await h.plane.updatePluginPolicy('space-a', {
      disabledPlugins: ['@no996/workbench-brand', 'no996-workbench-memory'],
    }))
    assert.equal(repeated.restartRequired, false)
    assert.equal(repeated.space.summary.revision, revisionAfterFirst)

    // 列表反映最新策略；B 不受影响且未启动。
    const listed = value(await h.plane.listSpaces())
    const viewA = listed.spaces.find((item) => item.summary.id === 'space-a')!
    const viewB = listed.spaces.find((item) => item.summary.id === 'space-b')!
    assert.deepEqual(viewA.summary.disabledPlugins, ['no996-workbench-brand', 'no996-workbench-memory'])
    assert.deepEqual(viewB.summary.disabledPlugins, [])
    assert.equal(h.host.counts.startsBySpace['space-b'] ?? 0, 0)

    // 停止 B（原本停止）后更新：restartRequired=false；策略只落在 B。
    const stoppedUpdateB = value(await h.plane.updatePluginPolicy('space-b', {
      disabledPlugins: ['no996-workbench-business'],
    }))
    assert.equal(stoppedUpdateB.restartRequired, false)
    assert.deepEqual([...stoppedUpdateB.space.summary.disabledPlugins], ['no996-workbench-business'])
    const aAfterB = value(await h.manager.get('space-a'))
    assert.deepEqual(aAfterB.disabledPlugins, ['no996-workbench-brand', 'no996-workbench-memory'])

    // 未知 id / 非法输入被拒绝且不改写已有策略。
    const unknown = await h.plane.updatePluginPolicy('space-b', { disabledPlugins: ['no996-workbench-nope'] })
    assert.equal(errorOf(unknown).code, 'SPACE_INVALID_PLUGIN_POLICY')
    const nonString = await h.plane.updatePluginPolicy('space-b', { disabledPlugins: [42 as unknown as string] })
    assert.equal(errorOf(nonString).code, 'SPACE_INVALID_PLUGIN_POLICY')
    const extraField = await h.plane.updatePluginPolicy('space-b', {
      disabledPlugins: [],
      unexpected: true,
    } as unknown as { disabledPlugins: readonly string[] })
    assert.equal(errorOf(extraField).code, 'CONTROL_INVALID_INPUT')
    const missing = await h.plane.updatePluginPolicy('space-missing', { disabledPlugins: [] })
    assert.equal(errorOf(missing).code, 'SPACE_NOT_FOUND')
    const bAfterErrors = value(await h.manager.get('space-b'))
    assert.deepEqual(bAfterErrors.disabledPlugins, ['no996-workbench-business'])

    // A 停止后重新启动（控制面 startSpace 走 manager.acquire）→ 新实例请求携带最新策略。
    value(await h.plane.stopSpace('space-a'))
    value(await h.plane.startSpace('space-a'))
    assert.equal(h.host.counts.startsBySpace['space-a'], 2)
    const latestRequest = h.host.counts.requests.filter((request) => request.spaceId === 'space-a').at(-1)
    assert.deepEqual(latestRequest?.disabledPlugins, ['no996-workbench-brand', 'no996-workbench-memory'])
    // 策略已写入注册表，供下次进程读取。
    const registry = JSON.parse(await readFile(join(h.root, '.spaces-registry.json'), 'utf8')) as {
      spaces: Array<{ id: string; disabledPlugins: string[] }>
    }
    assert.deepEqual(registry.spaces.find((item) => item.id === 'space-a')?.disabledPlugins, ['no996-workbench-brand', 'no996-workbench-memory'])
    assert.deepEqual(registry.spaces.find((item) => item.id === 'space-b')?.disabledPlugins, ['no996-workbench-business'])
  } finally {
    await h.close()
  }
})
