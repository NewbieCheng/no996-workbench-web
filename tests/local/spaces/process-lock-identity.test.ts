import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createSpaceManager, spacePathsFor } from '../../../server/spaces/index.ts'
import type { SpaceResult } from '../../../shared/space-contract.ts'
import {
  currentProcessStartedAt,
  pidMatchesStart,
  pidMatchesStartSync,
} from '../../../server/process-identity.ts'
import { createFakeHost } from '../control/fake-host.ts'

function value<T>(result: SpaceResult<T>): T {
  assert.equal(result.ok, true, result.ok ? '' : `${result.error.code} ${result.error.message}`)
  return result.value
}

test('process start identity distinguishes current process from a reused PID-era start', async () => {
  const current = currentProcessStartedAt()
  assert.ok(Math.abs(current - (Date.now() - process.uptime() * 1000)) < 2_000)
  assert.equal(await pidMatchesStart(process.pid, current), true)
  assert.equal(pidMatchesStartSync(process.pid, current), true)
  const longAgo = current - 10 * 60_000
  assert.equal(await pidMatchesStart(process.pid, longAgo), false)
  assert.equal(pidMatchesStartSync(process.pid, longAgo), false)
})

test('space manager reclaims a stale runtime lock even when its dead PID was reused by a live process', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-lock-identity-'))
  const host = createFakeHost()
  const manager = createSpaceManager({ rootDir: root, runtimeFactory: host.factory, idleTtlMs: 60_000 })
  try {
    value(await manager.create({ id: 'space-reused', label: '复用 PID' }))
    const lockPath = join(spacePathsFor(root, 'space-reused').spaceDir, '.runtime.lock')
    const oldStartedAt = currentProcessStartedAt(Date.now() - 10 * 60_000)
    await writeFile(lockPath, JSON.stringify({ pid: process.pid, nonce: 'old-dead-owner-nonce', at: Date.now() - 10 * 60_000, startedAt: oldStartedAt }), 'utf8')
    const lease = value(await manager.acquire('space-reused'))
    assert.equal(host.counts.requests.length, 1, 'stale lock must not block starting the new runtime')
    const raw = JSON.parse(await readFile(lockPath, 'utf8')) as { pid: number; nonce: string; startedAt: number }
    assert.equal(raw.pid, process.pid)
    assert.notEqual(raw.nonce, 'old-dead-owner-nonce')
    assert.ok(Math.abs(raw.startedAt - currentProcessStartedAt()) < 2_000)
    await lease.release()
  } finally {
    await manager.shutdown()
    await rm(root, { recursive: true, force: true })
  }
})

test('space manager still refuses a live lock owned by the current process with matching start identity', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-lock-live-'))
  const host = createFakeHost()
  const manager = createSpaceManager({ rootDir: root, runtimeFactory: host.factory, idleTtlMs: 60_000 })
  try {
    value(await manager.create({ id: 'space-live', label: '真实占用' }))
    const lockPath = join(spacePathsFor(root, 'space-live').spaceDir, '.runtime.lock')
    const original = JSON.stringify({ pid: process.pid, nonce: 'live-owner-nonce', at: Date.now(), startedAt: currentProcessStartedAt() })
    await writeFile(lockPath, original, 'utf8')
    const result = await manager.acquire('space-live')
    assert.equal(result.ok, false)
    if (!result.ok) assert.equal(result.error.code, 'SPACE_LOCKED')
    assert.equal(await readFile(lockPath, 'utf8'), original, 'a genuinely live lock must never be removed')
    assert.equal(host.counts.requests.length, 0)
    await unlink(lockPath)
    assert.equal(existsSync(lockPath), false)
  } finally {
    await manager.shutdown()
    await rm(root, { recursive: true, force: true })
  }
})
