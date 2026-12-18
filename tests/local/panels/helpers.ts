import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { createPanelService } from '../../../server/panels/index.ts'
import type { PanelService } from '../../../server/panels/index.ts'

export async function expectPanelError(
  promise: Promise<unknown> | (() => Promise<unknown>),
  code: string,
  includes?: string,
  status?: number,
): Promise<void> {
  const run = typeof promise === 'function' ? promise() : promise
  await assert.rejects(run, (error: any) => {
    assert.equal(error?.name, 'PanelError', `expected PanelError, got ${error?.name}: ${error?.message}`)
    assert.equal(error.code, code)
    if (status !== undefined) assert.equal(error.status, status)
    if (includes !== undefined) assert.ok(String(error.message).includes(includes), `expected message to include "${includes}", got: ${error.message}`)
    return true
  })
}

export const PRINCIPAL = 'local-user'

export function uuid(): string {
  return randomUUID()
}

export async function tempRoot(): Promise<{ rootDir: string; cleanup: () => Promise<void> }> {
  const rootDir = await mkdtemp(join(tmpdir(), 'no996-panels-test-'))
  return {
    rootDir,
    cleanup: async () => {
      await rm(rootDir, { recursive: true, force: true })
    },
  }
}

export interface PanelHarness {
  rootDir: string
  service: PanelService
  cleanup: () => Promise<void>
  restart: () => PanelService
  createService: (principalId?: string) => PanelService
}

export async function createHarness(principalId: string = PRINCIPAL): Promise<PanelHarness> {
  const temp = await tempRoot()
  const createService = (principal: string = principalId) =>
    createPanelService({ rootDir: temp.rootDir, principalId: principal })
  const harness: PanelHarness = {
    rootDir: temp.rootDir,
    service: createService(principalId),
    cleanup: temp.cleanup,
    restart: () => createService(principalId),
    createService,
  }
  return harness
}

/** Valid panel draft for service/route tests. */
export function panelDraft(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    name: '上新面板',
    description: '每周上新协作方法',
    kind: 'collab',
    scope: 'personal',
    projectId: null,
    pageId: 'moments',
    sourceKind: 'blank',
    fields: [
      { key: 'product', label: '产品', kind: 'text', required: true, placeholder: '例如：AI超级助理 330 mL' },
      { key: 'sellingPoints', label: '卖点', kind: 'textarea', required: false },
      { key: 'channel', label: '渠道', kind: 'select', required: false, options: ['朋友圈', '小红书'] },
    ],
    blocks: [
      { id: 'inputs', type: 'inputs', title: '本次输入' },
      { id: 'steps', type: 'steps', title: '谁做什么' },
      { id: 'outputs', type: 'outputs', title: '交付与结果' },
      { id: 'review', type: 'review', title: '审核与确认' },
    ],
    roles: [
      { id: 'writer', name: '写作岗', brief: '按本次输入写稿，不对外发布' },
      { id: 'reviewer', name: '审核岗', brief: '审核交付并给出通过或退回意见' },
    ],
    steps: [
      {
        key: 'write',
        name: '写稿',
        roleId: 'writer',
        dependsOn: [],
        instruction: '按卖点写三稿，只写入 copyDraft',
        outputSlot: 'copyDraft',
        reviewGate: false,
      },
      {
        key: 'review',
        name: '审核',
        roleId: 'reviewer',
        dependsOn: ['write'],
        instruction: '审核 copyDraft，只写入 reviewNotes',
        outputSlot: 'reviewNotes',
        reviewGate: true,
      },
    ],
    defaultView: 'design',
    ...overrides,
  }
}

export async function saveDraft(
  h: PanelHarness,
  overrides: Record<string, unknown> = {},
  requestId: string = uuid(),
): Promise<Record<string, any>> {
  const saved = await h.service.savePanel({ requestId, ...panelDraft(overrides) } as any)
  return saved as Record<string, any>
}
