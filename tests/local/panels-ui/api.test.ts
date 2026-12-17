import test from 'node:test'
import assert from 'node:assert/strict'
import type { ZodType } from 'zod'
import {
  PANEL_LIMITS,
  PanelDeleteResultSchema,
  PanelProposalSchema,
  PanelSnapshotSchema,
  PanelSpecSchema,
  PanelWorkSchema,
  WorkReceiveResultSchema,
} from '../../../shared/panel-contract.ts'
import {
  PANEL_PATHS,
  createPanelApi,
  describePanelError,
  isAbortError,
  type PanelApiClient,
} from '../../../src/features/panels/api.ts'
import { LocalApiError } from '../../../src/services/local-workbench/errors.ts'

interface RecordedCall {
  path: string
  body: unknown
  schema: unknown
  signal: AbortSignal | undefined
}

function makeFakeClient(): { client: PanelApiClient; calls: RecordedCall[] } {
  const calls: RecordedCall[] = []
  const client: PanelApiClient = {
    async postDomain<T>(path: string, body: unknown, schema: ZodType<T>, signal?: AbortSignal): Promise<T> {
      calls.push({ path, body, schema, signal })
      return undefined as T
    },
  }
  return { client, calls }
}

test('面板 API 全部走 client.postDomain，路径与响应 schema 和真实 server 路由一致', async () => {
  const { client, calls } = makeFakeClient()
  const api = createPanelApi(client)
  const signal = new AbortController().signal

  await api.snapshot(signal, 'req-snapshot-0001')
  await api.savePanel({ requestId: 'req-save-0000001', name: '面板' }, signal)
  await api.pinPanel({ requestId: 'req-pin-00000001', id: 'p1', expectedRevision: 1, pinned: true }, signal)
  await api.archivePanel({ requestId: 'req-arch-0000001', id: 'p1', expectedRevision: 2, archived: true }, signal)
  await api.duplicatePanel({ requestId: 'req-dup-00000001', id: 'p1' }, signal)
  await api.deletePanel({ requestId: 'req-del-00000001', id: 'p1', expectedRevision: 3 }, signal)
  await api.proposalFromText({ requestId: 'req-prop-0000001', text: '写三条卖点', pageId: null }, signal)
  await api.workCreate({ requestId: 'req-wc-000000001', panelId: 'p1', inputs: {} }, signal)
  await api.workUpdate({ requestId: 'req-wu-000000001', workId: 'w1', expectedRevision: 1, inputs: {} }, signal)
  await api.workHandoff({ requestId: 'req-wh-000000001', workId: 'w1', expectedRevision: 2, text: '交接' }, signal)
  await api.workReceive({ requestId: 'req-wr-000000001', workId: 'w1', expectedRevision: 3, slot: 'slot', text: '稿' }, signal)
  await api.workList({ requestId: 'req-wl-000000001', panelId: 'p1' }, signal)
  await api.workGet({ requestId: 'req-wg-000000001', workId: 'w1' }, signal)
  await api.workArchive({ requestId: 'req-wa-000000001', workId: 'w1', expectedRevision: 4 }, signal)

  assert.deepEqual(
    calls.map((call) => call.path),
    [
      '/panels/snapshot',
      '/panels/save',
      '/panels/pin',
      '/panels/archive',
      '/panels/duplicate',
      '/panels/delete',
      '/panels/proposal-from-text',
      '/panels/work/create',
      '/panels/work/update',
      '/panels/work/handoff',
      '/panels/work/receive',
      '/panels/work/list',
      '/panels/work/get',
      '/panels/work/archive',
    ],
  )
  assert.deepEqual(Object.values(PANEL_PATHS), calls.map((call) => call.path))
  assert.equal(calls[0]?.schema, PanelSnapshotSchema)
  assert.equal(calls[1]?.schema, PanelSpecSchema)
  assert.equal(calls[2]?.schema, PanelSpecSchema)
  assert.equal(calls[3]?.schema, PanelSpecSchema)
  assert.equal(calls[4]?.schema, PanelSpecSchema)
  assert.equal(calls[5]?.schema, PanelDeleteResultSchema)
  assert.equal(calls[6]?.schema, PanelProposalSchema)
  assert.equal(calls[7]?.schema, PanelWorkSchema)
  assert.equal(calls[8]?.schema, PanelWorkSchema)
  assert.equal(calls[9]?.schema, PanelWorkSchema)
  assert.equal(calls[10]?.schema, WorkReceiveResultSchema)
  assert.equal(calls[12]?.schema, PanelWorkSchema)
  assert.equal(calls[13]?.schema, PanelWorkSchema)
  assert.equal(calls.every((call) => call.signal === signal), true)
  assert.deepEqual(calls[0]?.body, { requestId: 'req-snapshot-0001' })
  // work/list uses an array of PanelWorkSchema
  assert.equal(typeof calls[11]?.schema.safeParse, 'function')
  assert.equal(calls[11]?.schema.safeParse([]).success, true)
  assert.equal(calls[11]?.schema.safeParse([{}]).success, false)
})

test('ApiError 映射为可展示文案；未知异常不泄露原始内容；取消可识别', () => {
  const known = new LocalApiError(
    { code: 'REQUEST_CONFLICT', message: '面板修订已变化，请重新读取', action: 'review' },
    { kind: 'http', status: 409 },
  )
  assert.equal(describePanelError(known), '面板修订已变化，请重新读取')
  assert.equal(describePanelError(new Error('secret stack /tmp/x')), '操作未完成，请稍后重试；如果问题持续，请刷新后核对当前修订。')
  assert.equal(describePanelError('raw'), '操作未完成，请稍后重试；如果问题持续，请刷新后核对当前修订。')
  assert.equal(isAbortError({ name: 'AbortError' }), true)
  assert.equal(isAbortError(new Error('AbortError')), false)
  assert.equal(isAbortError(null), false)
})

test('交接与收稿长度上限与共享合同一致（页面组装依据）', () => {
  assert.equal(PANEL_LIMITS.handoffText, 8000)
  assert.equal(PANEL_LIMITS.outputText, 20000)
  assert.equal(PANEL_LIMITS.proposalText, 4000)
})
