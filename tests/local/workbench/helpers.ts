import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import type { WorkbenchPort } from '../../../shared/workbench-port.ts'
import type { Snapshot } from '../../../shared/workbench-contract.ts'
import { createWorkbench } from '../../../server/workbench/index.ts'
import type { WorkbenchOptions } from '../../../server/workbench/index.ts'
import { FakeRuntime } from './fake-runtime.ts'

export { expectRejects } from './fake-runtime.ts'

export const WORKSPACE_ID = 'local-workbench'
export const PRINCIPAL_ID = 'local-user'
export const scope = { workspaceId: WORKSPACE_ID, principalId: PRINCIPAL_ID }

export function uuid(): string {
  return randomUUID()
}

export async function tempRoot(): Promise<{ rootDir: string; cleanup: () => Promise<void> }> {
  const rootDir = await mkdtemp(join(tmpdir(), 'no996-workbench-test-'))
  return {
    rootDir,
    cleanup: async () => {
      await rm(rootDir, { recursive: true, force: true })
    },
  }
}

export interface Harness {
  rootDir: string
  runtime: FakeRuntime
  workbench: WorkbenchPort
  cleanup: () => Promise<void>
  restart: (options?: Partial<WorkbenchOptions>) => Harness
}

export async function createHarness(options: Partial<WorkbenchOptions> = {}): Promise<Harness> {
  const temp = await tempRoot()
  return harnessFor(temp.rootDir, temp.cleanup, options)
}

function harnessFor(
  rootDir: string,
  cleanup: () => Promise<void>,
  options: Partial<WorkbenchOptions> = {},
  runtime = new FakeRuntime(),
): Harness {
  const workbench = createWorkbench({
    runtime,
    rootDir,
    workspaceId: WORKSPACE_ID,
    principalId: PRINCIPAL_ID,
    stopTimeoutMs: 300,
    stopSettleTimeoutMs: 100,
    ...options,
  })
  const harness: Harness = {
    rootDir,
    runtime,
    workbench,
    cleanup,
    restart: (override: Partial<WorkbenchOptions> = {}) => {
      const config: Partial<WorkbenchOptions> = {
        workspaceId: WORKSPACE_ID,
        principalId: PRINCIPAL_ID,
        ...options,
        ...override,
      }
      return harnessFor(rootDir, cleanup, config)
    },
  }
  return harness
}

export async function newConversation(harness: Harness): Promise<string> {
  const result = await harness.workbench.create(scope, uuid())
  return result.conversationId
}

export async function waitForSnapshot(
  workbench: WorkbenchPort,
  conversationId: string,
  predicate: (snapshot: Snapshot) => boolean,
  label: string,
  timeoutMs = 3000,
): Promise<Snapshot> {
  const deadline = Date.now() + timeoutMs
  for (;;) {
    const snapshot = await workbench.snapshot(scope, conversationId)
    if (predicate(snapshot)) return snapshot
    if (Date.now() > deadline) {
      throw new Error(`timed out waiting for snapshot: ${label}; latest=${JSON.stringify(snapshot.latestRun)}`)
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 2))
  }
}
