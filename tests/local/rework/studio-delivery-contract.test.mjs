import test from 'node:test'
import assert from 'node:assert/strict'
import { unreadCountsByPage } from '../../../shared/studio-delivery.ts'
import {
  getDeliveryState,
  markDeliveryViewed,
  refreshDeliveries,
  resetDeliveryStoreForTests,
  subscribeDeliveries,
} from '../../../shared/workbench-delivery-store.ts'

const base = {
  id: 'delivery-1', pageId: 'product-hub', pageLabel: '产品中心', title: '新品卖点',
  summary: '核心卖点', content: '真实文本', createdAt: 10, status: 'unread',
  rootSessionId: 'root-1', memberId: 'child-1', memberName: '产品策划', taskId: 'task-1',
  actionId: 'product-hub:generate', skillName: 'no996-studio-product-selling-points',
  skillVersion: '1.0.0', contentHash: 'a'.repeat(64), seq: 4, historyId: 'version-1',
}

test('unread summary counts only unread deliveries per page', () => {
  assert.deepEqual(unreadCountsByPage([
    base,
    { ...base, id: 'delivery-2', status: 'viewed' },
    { ...base, id: 'delivery-3', pageId: 'persona' },
  ]), { 'product-hub': 1, persona: 1 })
})

test('store mirrors host state, forwards viewed and never clears siblings', async (t) => {
  resetDeliveryStoreForTests()
  const originalFetch = globalThis.fetch
  const calls = []
  const viewedState = {
    revision: 2,
    deliveries: [{ ...base, status: 'viewed' }],
    unreadByPage: { 'product-hub': 0 },
  }
  globalThis.fetch = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) })
    const data = url.endsWith('/viewed')
      ? viewedState
      : { revision: 1, deliveries: [base], unreadByPage: { 'product-hub': 1 } }
    return new Response(JSON.stringify({ ok: true, data }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  t.after(() => { globalThis.fetch = originalFetch; resetDeliveryStoreForTests() })
  let notifications = 0
  const unsubscribe = subscribeDeliveries(() => { notifications += 1 })
  t.after(unsubscribe)

  await refreshDeliveries()
  assert.equal(getDeliveryState().unreadByPage['product-hub'], 1)
  assert.equal(calls[0].body && calls[0].url, '/local/v1/studio-deliveries/state')
  await markDeliveryViewed('delivery-1')
  assert.equal(calls.at(-1).url, '/local/v1/studio-deliveries/viewed')
  assert.deepEqual(calls.at(-1).body, { id: 'delivery-1' })
  assert.equal(getDeliveryState().deliveries[0].status, 'viewed')
  assert.equal(getDeliveryState().unreadByPage['product-hub'], undefined)
  assert.ok(notifications >= 2)
})
