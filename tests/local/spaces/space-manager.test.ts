import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  createSpaceManager,
  spaceIdIsValid,
  spacePathsFor,
} from '../../../server/spaces/index.ts'
import type { SpaceInstance, SpaceResult, SpaceRuntimeFactory } from '../../../shared/space-contract.ts'

function value<T>(result: SpaceResult<T>): T {
  assert.equal(result.ok, true, result.ok ? '' : `${result.error.code} ${result.error.message}`)
  return result.value
}

function code<T>(result: SpaceResult<T>): string {
  assert.equal(result.ok, false)
  return result.ok ? '' : result.error.code
}

async function until(check: () => boolean | Promise<boolean>, timeout = 1_500): Promise<void> {
  const deadline = Date.now() + timeout
  while (!(await check())) {
    if (Date.now() > deadline) throw new Error('condition timed out')
    await new Promise((done) => setTimeout(done, 8))
  }
}

function fakeRuntime(onClose?: () => Promise<void> | void): { runtime: SpaceInstance; closes: number } {
  const state = {
    closes: 0,
    runtime: {
      async close() {
        state.closes += 1
        await onClose?.()
      },
    },
  }
  return state
}

interface Counter {
  starts: number
  closes: number
  aborted: number
}

function countingFactory(options: {
  failStarts?: number
  failCloses?: number
  gate?: () => Promise<void>
  failGate?: () => Promise<void>
} = {}): { factory: SpaceRuntimeFactory; counts: Counter } {
  const counts: Counter = { starts: 0, closes: 0, aborted: 0 }
  const factory: SpaceRuntimeFactory = {
    async start(request) {
      counts.starts += 1
      request.signal.addEventListener('abort', () => { counts.aborted += 1 })
      if (counts.starts <= (options.failStarts ?? 0)) {
        if (options.failGate) await options.failGate()
        throw new Error('secret-path-must-not-leak')
      }
      if (options.gate) await options.gate()
      return {
        async close() {
          counts.closes += 1
          if (counts.closes <= (options.failCloses ?? 0)) throw new Error('secret-close-path-must-not-leak')
        },
      }
    },
  }
  return { factory, counts }
}

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), 'no996-space-s1-'))
  try {
    await run(root)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

test('space path contract rejects traversal and unsafe roots', () => {
  assert.equal(spaceIdIsValid('space-alpha'), true)
  assert.equal(spaceIdIsValid('../personal'), false)
  assert.equal(spaceIdIsValid('Space-Upper'), false)
  assert.equal(spaceIdIsValid('ab'), false)
  assert.throws(() => spacePathsFor('relative/root', 'space-alpha'))
  assert.throws(() => spacePathsFor(resolve('.'), '../escape' as never))
  assert.throws(() => createSpaceManager({ rootDir: 'relative', runtimeFactory: countingFactory().factory }))
  assert.throws(() => createSpaceManager({ rootDir: homedir(), runtimeFactory: countingFactory().factory }))
  const paths = spacePathsFor(resolve(tmpdir(), 'explicit-root'), 'space-alpha')
  assert.equal(existsSync(paths.spaceDir), false)
  assert.deepEqual([paths.dshHome, paths.workspace, paths.workbench, paths.state].map((item) => item.split(/[\\/]/).at(-1)), ['dsh-home', 'workspace', 'workbench', 'state'])
})

test('create/list/get allocate isolated private directories and return sanitized summaries only', async () => {
  await withRoot(async (root) => {
    const manager = createSpaceManager({ rootDir: root, runtimeFactory: countingFactory().factory })
    try {
      const created = await manager.create({ id: 'space-alpha', label: '  空间甲  ' })
      const summary = value(created)
      assert.equal(summary.id, 'space-alpha')
      assert.equal(summary.label, '空间甲')
      assert.equal(summary.state, 'stopped')
      assert.equal(summary.revision, 1)
      assert.equal(JSON.stringify(summary).includes(root), false)
      const paths = spacePathsFor(root, 'space-alpha')
      for (const directory of [paths.spaceDir, paths.dshHome, paths.workspace, paths.workbench, paths.state]) {
        assert.equal(existsSync(directory), true, directory)
      }
      const registry = await readFile(resolve(root, '.spaces-registry.json'), 'utf8')
      assert.equal(registry.includes(root), false)
      assert.equal(registry.includes('secret'), false)
      assert.equal(code(await manager.create({ id: 'space-alpha', label: '重复' })), 'SPACE_ALREADY_EXISTS')
      assert.equal(code(await manager.create({ id: '../escape', label: '坏' })), 'SPACE_INVALID_ID')
      assert.equal(code(await manager.create({ id: 'space-empty', label: '   ' })), 'SPACE_INVALID_ID')
      await mkdir(join(root, 'spaces', 'space-orphan'))
      assert.equal(code(await manager.create({ id: 'space-orphan', label: '孤儿目录' })), 'SPACE_ALREADY_EXISTS')
      assert.deepEqual(value(await manager.list()).map((item) => item.id), ['space-alpha'])
      assert.equal(value(await manager.get('space-alpha')).label, '空间甲')
      assert.equal(code(await manager.get('space-unknown')), 'SPACE_NOT_FOUND')
      assert.equal(code(await manager.acquire('space-unknown')), 'SPACE_NOT_FOUND')
    } finally {
      await manager.shutdown()
    }
  })
})

test('concurrent acquire single-flights startup, reference counts leases and reclaims only after idle TTL', async () => {
  await withRoot(async (root) => {
    let releaseStart!: () => void
    const gate = new Promise<void>((done) => { releaseStart = done })
    const { factory, counts } = countingFactory({ gate: () => gate })
    const manager = createSpaceManager({ rootDir: root, runtimeFactory: factory, idleTtlMs: 35 })
    try {
      value(await manager.create({ id: 'space-one', label: '一' }))
      const first = manager.acquire('space-one')
      const second = manager.acquire('space-one')
      await until(() => counts.starts === 1)
      assert.equal(value(await manager.get('space-one')).state, 'starting')
      releaseStart()
      const [a, b] = await Promise.all([first, second])
      const leaseA = value(a)
      const leaseB = value(b)
      assert.equal(leaseA.space.state, 'ready')
      assert.equal(leaseB.space.state, 'ready')
      assert.equal(counts.starts, 1)
      assert.equal(counts.closes, 0)

      await leaseA.release()
      await leaseA.release()
      await new Promise((done) => setTimeout(done, 55))
      assert.equal(counts.closes, 0, 'another lease still holds the runtime')
      assert.equal(value(await manager.get('space-one')).state, 'ready')
      await leaseB.release()
      await leaseB.release()
      await until(() => counts.closes === 1)
      // 等异步注册表写完后再检查最终状态与锁已释放；并行测试负载下不能用固定 35ms 赌调度。
      await until(async () => value(await manager.get('space-one')).state === 'stopped')
      assert.equal(value(await manager.get('space-one')).state, 'stopped')
      assert.equal(existsSync(join(spacePathsFor(root, 'space-one').spaceDir, '.runtime.lock')), false)

      const next = value(await manager.acquire('space-one'))
      assert.equal(counts.starts, 2, 'stopped space starts a fresh runtime')
      assert.equal(next.space.state, 'ready')
      await next.release()
    } finally {
      await manager.shutdown()
    }
    assert.equal(counts.closes, 2)
  })
})

test('re-acquire during draining cancels idle retirement and keeps the same runtime', async () => {
  await withRoot(async (root) => {
    const { factory, counts } = countingFactory()
    const manager = createSpaceManager({ rootDir: root, runtimeFactory: factory, idleTtlMs: 60 })
    try {
      value(await manager.create({ id: 'space-two', label: '二' }))
      const lease = value(await manager.acquire('space-two'))
      await lease.release()
      assert.equal(value(await manager.get('space-two')).state, 'draining')
      await new Promise((done) => setTimeout(done, 15))
      const revived = value(await manager.acquire('space-two'))
      assert.equal(revived.space.state, 'ready')
      await new Promise((done) => setTimeout(done, 85))
      assert.equal(counts.starts, 1)
      assert.equal(counts.closes, 0)
      await revived.release()
      await until(() => counts.closes === 1)
    } finally {
      await manager.shutdown()
    }
  })
})

test('startup failure stays honest, does not cache a broken runtime and can be retried', async () => {
  await withRoot(async (root) => {
    const { factory, counts } = countingFactory({ failStarts: 1 })
    const manager = createSpaceManager({ rootDir: root, runtimeFactory: factory })
    try {
      value(await manager.create({ id: 'space-retry', label: '重试' }))
      const first = await manager.acquire('space-retry')
      assert.equal(code(first), 'SPACE_START_FAILED')
      const failed = value(await manager.get('space-retry'))
      assert.equal(failed.state, 'error')
      assert.equal(failed.lastError?.code, 'SPACE_START_FAILED')
      assert.equal(failed.lastError?.message.includes('secret'), false)
      assert.equal(existsSync(join(spacePathsFor(root, 'space-retry').spaceDir, '.runtime.lock')), false)
      const lease = value(await manager.acquire('space-retry'))
      assert.equal(lease.space.state, 'ready')
      assert.equal(counts.starts, 2)
      await lease.release()
    } finally {
      await manager.shutdown()
    }
  })
})

test('close failure releases the lock, marks error and a later acquire builds a clean instance', async () => {
  await withRoot(async (root) => {
    const { factory, counts } = countingFactory({ failCloses: 1 })
    const manager = createSpaceManager({ rootDir: root, runtimeFactory: factory, idleTtlMs: 12 })
    try {
      value(await manager.create({ id: 'space-stop', label: '停止重试' }))
      const lease = value(await manager.acquire('space-stop'))
      await lease.release()
      await until(() => counts.closes === 1)
      await new Promise((done) => setTimeout(done, 30))
      const failed = value(await manager.get('space-stop'))
      assert.equal(failed.state, 'error')
      assert.equal(failed.lastError?.code, 'SPACE_STOP_FAILED')
      assert.equal(failed.lastError?.message.includes('secret'), false)
      const again = value(await manager.acquire('space-stop'))
      assert.equal(again.space.state, 'ready')
      assert.equal(counts.starts, 2)
      await again.release()
    } finally {
      await manager.shutdown()
    }
    assert.equal(counts.closes, 2)
  })
})

test('maxActive rejects an extra space without poisoning its own lease accounting', async () => {
  await withRoot(async (root) => {
    const { factory, counts } = countingFactory()
    const manager = createSpaceManager({ rootDir: root, runtimeFactory: factory, maxActive: 1, idleTtlMs: 15 })
    try {
      value(await manager.create({ id: 'space-a', label: 'A' }))
      value(await manager.create({ id: 'space-b', label: 'B' }))
      const a = value(await manager.acquire('space-a'))
      assert.equal(code(await manager.acquire('space-b')), 'SPACE_LIMIT_REACHED')
      assert.equal(value(await manager.get('space-b')).state, 'stopped')
      await a.release()
      await until(async () => counts.closes === 1 && (await manager.get('space-a')).ok
        && value(await manager.get('space-a')).state === 'stopped')
      const b = value(await manager.acquire('space-b'))
      assert.equal(b.space.id, 'space-b')
      await b.release()
    } finally {
      await manager.shutdown()
    }
    assert.equal(counts.starts, 2)
    assert.equal(counts.closes, 2)
  })
})

test('two managers cannot both own the same space; a later manager acquires after clean release', async () => {
  await withRoot(async (root) => {
    const aFactory = countingFactory()
    const bFactory = countingFactory()
    const a = createSpaceManager({ rootDir: root, runtimeFactory: aFactory.factory, idleTtlMs: 20_000 })
    const b = createSpaceManager({ rootDir: root, runtimeFactory: bFactory.factory, idleTtlMs: 20_000 })
    try {
      value(await a.create({ id: 'space-lock', label: '锁' }))
      const lease = value(await a.acquire('space-lock'))
      assert.equal(code(await b.acquire('space-lock')), 'SPACE_LOCKED')
      assert.equal(bFactory.counts.starts, 0)
      await lease.release()
      await a.shutdown()
      assert.equal(aFactory.counts.closes, 1)
      const fromB = value(await b.acquire('space-lock'))
      assert.equal(fromB.space.state, 'ready')
      assert.equal(bFactory.counts.starts, 1)
      assert.equal(code(await a.acquire('space-lock')), 'SPACE_START_FAILED', 'shut-down manager does not restart')
      await fromB.release()
    } finally {
      await a.shutdown()
      await b.shutdown()
    }
    assert.equal(aFactory.counts.closes, 1)
    assert.equal(bFactory.counts.closes, 1)
  })
})

test('restart treats abandoned lock/ready metadata as stopped and recovers without auto-start', async () => {
  await withRoot(async (root) => {
    const crashed = createSpaceManager({ rootDir: root, runtimeFactory: countingFactory().factory, idleTtlMs: 20_000 })
    const recoverFactory = countingFactory()
    let recordsAfterRecovery: unknown
    try {
      value(await crashed.create({ id: 'space-crash', label: '恢复' }))
      value(await crashed.acquire('space-crash'))
      // 模拟旧进程已经不存活；不运行 crashed.shutdown 或 close，直接由新 manager 加载磁盘现场。
      const recovered = createSpaceManager({
        rootDir: root,
        runtimeFactory: recoverFactory.factory,
        pidIsAlive: () => false,
      })
      try {
        assert.equal(value(await recovered.list())[0]?.state, 'stopped')
        assert.equal(recoverFactory.counts.starts, 0)
        assert.equal(existsSync(join(spacePathsFor(root, 'space-crash').spaceDir, '.runtime.lock')), false)
        const lease = value(await recovered.acquire('space-crash'))
        assert.equal(lease.space.state, 'ready')
        assert.equal(recoverFactory.counts.starts, 1)
        await lease.release()
        recordsAfterRecovery = await recovered.get('space-crash')
      } finally {
        await recovered.shutdown()
      }
    } finally {
      await crashed.shutdown()
    }
    assert.equal(recoverFactory.counts.closes, 1)
    assert.ok(recordsAfterRecovery)
  })
})

test('shutdown is idempotent, closes owned runtimes once and refuses later acquire', async () => {
  await withRoot(async (root) => {
    const { factory, counts } = countingFactory()
    const manager = createSpaceManager({ rootDir: root, runtimeFactory: factory })
    value(await manager.create({ id: 'space-off', label: '关' }))
    const lease = value(await manager.acquire('space-off'))
    await Promise.all([manager.shutdown(), manager.shutdown()])
    assert.equal(counts.closes, 1)
    assert.equal(code(await manager.acquire('space-off')), 'SPACE_START_FAILED')
    await lease.release()
    assert.equal(counts.closes, 1)
    await manager.shutdown()
    assert.equal(counts.closes, 1)
  })
})

test('corrupt registry and concurrent same-id creation fail closed without overwriting data', async () => {
  await withRoot(async (root) => {
    const { factory } = countingFactory()
    const manager = createSpaceManager({ rootDir: root, runtimeFactory: factory })
    try {
      value(await manager.create({ id: 'space-0', label: '空' }))
    } finally {
      await manager.shutdown()
    }
    const registry = resolve(root, '.spaces-registry.json')
    const original = await readFile(registry, 'utf8')
    await writeFile(registry, '{"version":1,"spaces":[{"id":"../bad"}]}')
    const broken = createSpaceManager({ rootDir: root, runtimeFactory: factory })
    assert.equal(code(await broken.list()), 'SPACE_REGISTRY_FAILED')
    assert.equal(code(await broken.create({ id: 'space-new', label: '新' })), 'SPACE_REGISTRY_FAILED')
    assert.equal(await readFile(registry, 'utf8'), '{"version":1,"spaces":[{"id":"../bad"}]}')
    await writeFile(registry, original)
    const repaired = createSpaceManager({ rootDir: root, runtimeFactory: factory })
    try {
      const results = await Promise.all([1, 2, 3, 4].map(() => repaired.create({ id: 'space-race', label: '竞争' })))
      assert.equal(results.filter((item) => item.ok).length, 1)
      assert.equal(results.filter((item) => !item.ok && item.error.code === 'SPACE_ALREADY_EXISTS').length, 3)
      assert.equal(value(await repaired.list()).length, 2)
    } finally {
      await repaired.shutdown()
    }
  })
})
