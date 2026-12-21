import assert from 'node:assert/strict'
import { isolated } from './live.mjs'

await isolated(async ({ page, create, post }) => {
  const errors = []
  const paths = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => paths.push(new URL(request.url()).pathname))

  // Establish a space default model without touching the batch plan. This
  // lets the panel's "new blank lead root" path work on explicit confirm.
  await create('no996-text')
  await page.waitForSelector('[data-stage3-root]', { timeout: 120000 })
  await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {})
  await page.waitForTimeout(1500)
  await page.click('[data-stage3-batch-open="top"]')
  await page.waitForSelector('[data-studio-batch-dialog]')
  assert.equal(await page.locator('[data-batch-error]').count(), 0)

  // Row 1: real titles:generate action (no996-text).
  await page.locator('[data-batch-action="r1"]').selectOption('titles:generate')
  await page.locator('[data-batch-field="r1:topic"]').fill('雨天通勤杯收纳')
  await page.locator('[data-batch-field="r1:audience"]').fill('上班族')
  assert.equal(await page.locator('[data-batch-field="r1:count"]').inputValue(), '3')

  // Row 2: independent review action (no996-review), dependent on row 1.
  await page.click('[data-batch-add-row]')
  await page.locator('[data-batch-action="r2"]').selectOption('copy:review')
  await page.locator('[data-batch-field="r2:targetText"]').fill(
    '雨天把杯子放进通勤包外层干区，伞和水杯分开放，杯盖拧紧后再套上防漏袋。',
  )
  await page.locator('[data-batch-more="r2"] > summary').click()
  await page.locator('[data-batch-depends="r2:r1"]').check()

  const beforePreview = paths.length
  await page.click('[data-batch-preview]')
  await page.waitForSelector('[data-batch-preview-result]')
  assert.equal(await page.locator('[data-batch-preview-result]').getAttribute('data-batch-preview-valid'), 'true')
  assert.match(await page.locator('[data-batch-preview-row="r1"]').innerText(), /no996-studio-viral-titles@1\.0\.0/)
  assert.match(await page.locator('[data-batch-preview-row="r1"]').innerText(), /no996-text/)
  assert.match(await page.locator('[data-batch-preview-row="r2"]').innerText(), /no996-studio-review-draft@1\.0\.0/)
  assert.match(await page.locator('[data-batch-preview-row="r2"]').innerText(), /no996-review/)
  const previewPaths = paths.slice(beforePreview)
  assert.deepEqual(previewPaths.filter((path) => path === '/local/v1/stage3/batch/preview').length, 1)
  assert.equal(previewPaths.some((path) => /^\/api\/(session\/(create|prompt)|agentTeams|subagents)/.test(path)), false)
  assert.equal(previewPaths.some((path) => path === '/local/v1/stage3/batch/confirm'), false)
  assert.equal(await page.locator('[data-batch-confirm]').isEnabled(), true)

  await page.click('[data-batch-confirm]')
  await page.waitForSelector('[data-batch-status-view]')
  assert.equal(paths.filter((path) => path === '/local/v1/stage3/batch/confirm').length, 1)
  try {
    await page.waitForFunction(() => {
      const rows = [...document.querySelectorAll('[data-batch-row-status]')]
      return rows.length === 2 && rows.every((row) => ['candidate', 'failed'].includes(row.getAttribute('data-batch-row-state') ?? ''))
    }, undefined, { timeout: 150000 })
  } catch (error) {
    console.log('batch browser incomplete:', await page.locator('[data-batch-row-status]').evaluateAll((nodes) => nodes.map((node) => ({
      rowId: node.getAttribute('data-batch-row-status'),
      state: node.getAttribute('data-batch-row-state'),
      text: node.innerText.slice(0, 500),
    }))))
    console.log('batch browser debug', {
      paths: paths.slice(-24),
      dialog: await page.locator('[data-studio-batch-dialog]').allInnerTexts(),
      statusError: await page.locator('[data-batch-status-error]').allInnerTexts(),
      notice: await page.locator('[data-batch-notice]').allInnerTexts(),
      error: await page.locator('[data-batch-error]').allInnerTexts(),
      errors,
    })
    throw error
  }

  const states = await page.locator('[data-batch-row-status]').evaluateAll((nodes) => nodes.map((node) => ({
    rowId: node.getAttribute('data-batch-row-status'),
    state: node.getAttribute('data-batch-row-state'),
    error: node.querySelector('[data-batch-row-error]')?.textContent?.slice(0, 300) ?? '',
  })))
  assert.deepEqual(states.map((item) => [item.rowId, item.state]), [['r1', 'candidate'], ['r2', 'candidate']], JSON.stringify(states))
  assert.equal(await page.locator('[data-batch-task]').count(), 2)
  assert.equal((await page.locator('[data-batch-task]').allTextContents()).some((text) => text.includes('依赖 ')), true)

  // Explicit adoption: row 1 fills titles draft/version with Skill evidence.
  await page.click('[data-batch-adopt="r1"]')
  await page.waitForSelector('[data-batch-adoption="r1"][data-batch-adoption-state="ok"], [data-batch-adoption="r1"][data-batch-adoption-state="error"]', { timeout: 30000 })
  assert.equal(
    await page.locator('[data-batch-adoption="r1"]').getAttribute('data-batch-adoption-state'),
    'ok',
    await page.locator('[data-batch-adoption="r1"]').innerText(),
  )
  const titles = await post('/local/v1/panels/studio/snapshot', { pageId: 'titles', projectId: null })
  assert.equal(titles.draft.data.items.length, 3)
  assert.deepEqual(titles.draft.data.items.map((item) => item.origin), ['ai', 'ai', 'ai'])
  assert.equal(titles.draft.source.execution.actionId, 'titles:generate')
  assert.equal(titles.draft.source.execution.skill, 'no996-studio-viral-titles')
  assert.equal(titles.draft.source.execution.version, '1.0.0')
  assert.equal(titles.draft.source.execution.adoption, 'adopted')
  assert.ok(titles.history.length >= 1)
  assert.equal(titles.history[0].source.execution.skill, 'no996-studio-viral-titles')
  assert.equal(titles.history[0].source.execution.adoption, 'adopted')
  assert.equal(titles.history[0].source.sessionId, titles.draft.source.sessionId)

  // Explicit review adoption records a copy-page version without overwriting
  // any existing draft copy (review-only result).
  await page.click('[data-batch-adopt="r2"]')
  await page.waitForSelector('[data-batch-adoption="r2"][data-batch-adoption-state="ok"], [data-batch-adoption="r2"][data-batch-adoption-state="error"]', { timeout: 30000 })
  assert.equal(
    await page.locator('[data-batch-adoption="r2"]').getAttribute('data-batch-adoption-state'),
    'ok',
    await page.locator('[data-batch-adoption="r2"]').innerText(),
  )
  const copy = await post('/local/v1/panels/studio/snapshot', { pageId: 'copy', projectId: null })
  assert.equal(copy.history.length >= 1, true)
  assert.equal(copy.history[0].source.execution.actionId, 'copy:review')
  assert.equal(copy.history[0].source.execution.skill, 'no996-studio-review-draft')
  assert.equal(copy.history[0].source.execution.adoption, 'adopted')
  assert.equal(copy.draft, null, 'version-only review adoption must not create/overwrite a copy draft')

  // Refresh: the panel recovers the last receipt by id and reads official
  // projections; it does not resend confirm or reuse a new mutation.
  const confirmBeforeReload = paths.filter((path) => path === '/local/v1/stage3/batch/confirm').length
  await page.click('[data-batch-close]')
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 120000 })
  await page.waitForSelector('[data-stage3-root]', { timeout: 120000 })
  await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {})
  await page.waitForTimeout(1500)
  await page.click('[data-stage3-batch-open="top"]')
  await page.waitForSelector('[data-batch-status-view]', { timeout: 30000 })
  await page.waitForSelector('[data-batch-row-status="r1"][data-batch-row-state="candidate"]', { timeout: 30000 })
  await page.waitForSelector('[data-batch-row-status="r2"][data-batch-row-state="candidate"]', { timeout: 30000 })
  assert.equal(paths.filter((path) => path === '/local/v1/stage3/batch/confirm').length, confirmBeforeReload)
  assert.deepEqual(errors, [])
  console.log('真实 Host + Chromium：批量面板模板/多行/不同预设/依赖/真实 Skill 证据/采用草稿版本/刷新恢复通过')
})
