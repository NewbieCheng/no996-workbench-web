import assert from 'node:assert/strict'
import { isolated } from './live.mjs'

await isolated(async ({ page }) => {
  const errors = []
  const requests = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (path.startsWith('/local/v1/stage3/batch/')) requests.push(path)
  })
  await page.waitForSelector('[data-stage3-root]', { timeout: 120000 })
  await page.waitForTimeout(2500)
  await page.click('[data-stage3-batch-open="top"]')
  await page.waitForSelector('[data-studio-batch-dialog]')
  await page.locator('[data-batch-field="r1:topic"]').fill('容量阻断合成样例')

  // Capacity blocked in preview: no confirm button, no confirm request.
  const capacityHandler = (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      ok: true,
      data: {
        valid: false, contractVersion: '1.0.0', planDigest: null,
        rows: [{ rowId: 'r1', actionId: 'copy:generate', valid: false, issues: [{ rowId: 'r1', code: 'CAPACITY_INSUFFICIENT', message: '原生子成员可用容量不足（需要 1，可用 0）' }] }],
        issues: [{ code: 'CAPACITY_INSUFFICIENT', message: '原生子成员可用容量不足（需要 1，可用 0）' }],
        lead: { mode: 'new', sessionId: null, valid: false, capacity: { running: 0, limit: 0, available: 0, required: 1, sufficient: false } },
        limits: { maxRows: 8 },
      },
    }),
  })
  await page.route('**/local/v1/stage3/batch/preview', capacityHandler)
  await page.click('[data-batch-preview]')
  await page.waitForSelector('[data-batch-preview-result][data-batch-preview-valid="false"]')
  assert.match(await page.locator('[data-batch-preview-result]').innerText(), /容量不足|容量/)
  assert.equal(await page.locator('[data-batch-confirm]').isDisabled(), true)
  assert.equal(requests.filter((path) => path.endsWith('/confirm')).length, 0)
  await page.unroute('**/local/v1/stage3/batch/preview', capacityHandler)

  // Real preview after unblocking is valid; closing/cancelling creates no RPC.
  await page.click('[data-batch-preview]')
  await page.waitForSelector('[data-batch-preview-result][data-batch-preview-valid="true"]')
  assert.equal(await page.locator('[data-batch-confirm]').isEnabled(), true)
  const beforeCancel = requests.length
  await page.click('[data-batch-close]')
  await page.waitForSelector('[data-studio-batch-dialog]', { state: 'detached' })
  assert.deepEqual(requests.slice(beforeCancel), [])
  await page.click('[data-stage3-batch-open="top"]')
  await page.waitForSelector('[data-batch-preview-result]')

  // Ambiguous confirm: one request, no automatic resend, read-only recovery
  // view and explicit new-batch entry; no candidate or draft write occurs.
  let confirmCalls = 0
  const ambiguousHandler = async (route) => {
    confirmCalls += 1
    await new Promise((resolve) => setTimeout(resolve, 200))
    await route.fulfill({
      status: 409,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: false,
        error: { code: 'BATCH_CONFIRM_AMBIGUOUS', message: '模拟确认回执不明', action: 'review' },
      }),
    })
  }
  await page.route('**/local/v1/stage3/batch/confirm', ambiguousHandler)
  await page.click('[data-batch-confirm]')
  await page.waitForSelector('[data-batch-status-view]')
  await page.waitForTimeout(3200)
  assert.equal(confirmCalls, 1, 'ambiguous confirm must not auto-retry or duplicate')
  const notice = await page.locator('[data-batch-notice]').innerText()
  assert.match(notice, /回执不明/)
  assert.match(notice, /不会自动重发/)
  assert.equal(await page.locator('[data-batch-status-error]').count(), 1)
  assert.equal(await page.locator('[data-batch-new]').count(), 1)
  await page.click('[data-batch-new]')
  await page.waitForSelector('[data-batch-editor]')
  await page.waitForTimeout(500)
  assert.equal(confirmCalls, 1)
  assert.deepEqual(errors, [])
  await page.unroute('**/local/v1/stage3/batch/confirm', ambiguousHandler)
  console.log('Chromium 批量面板：容量阻断、取消不发出请求、回执不明只请求一次且不自动重发通过')
})
