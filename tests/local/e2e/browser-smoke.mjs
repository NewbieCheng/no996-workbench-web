/**
 * Manual browser acceptance for the built local workbench.
 * Usage: node_modules/node/bin/node.exe tests/local/e2e/browser-smoke.mjs <open-url.txt> <screenshot-dir>
 * Never prints the bootstrap URL or token.
 */
import { mkdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'

const [urlFile, screenshotDir] = process.argv.slice(2)
if (!urlFile || !screenshotDir) throw new Error('missing url file or screenshot dir')
const entryUrl = (await readFile(resolve(urlFile), 'utf8')).trim()
const outDir = resolve(screenshotDir)
await mkdir(outDir, { recursive: true })
const executablePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--no-first-run', '--no-default-browser-check'],
})
const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, locale: 'zh-CN' })
const page = await context.newPage()
const consoleErrors = []
const pageErrors = []
const externalRequests = []
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 240))
})
page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 240)))
page.on('request', (request) => {
  const url = request.url()
  if (!url.startsWith(entryUrl.slice(0, entryUrl.indexOf('/', 8)))) externalRequests.push(url.slice(0, 240))
})
const result = { pages: [], checks: [] }
try {
  await page.goto(entryUrl, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('[aria-label="打开 AI 对话"]', { timeout: 20_000 })
  await page.waitForFunction(() => !location.hash.includes('bootstrap'), null, { timeout: 10_000 })
  result.checks.push('bootstrap fragment cleared')
  result.checks.push(`title=${await page.title()}`)
  await page.screenshot({ path: resolve(outDir, '01-control-light.png'), fullPage: false })

  await page.getByRole('button', { name: '打开 AI 对话' }).click()
  await page.waitForSelector('[aria-label="输入消息"]', { timeout: 10_000 })
  result.checks.push(`assistant input disabled=${await page.getByLabel('输入消息').isDisabled()}`)
  await page.screenshot({ path: resolve(outDir, '02-assistant-setup.png'), fullPage: false })
  await page.getByRole('button', { name: '关闭对话' }).click()

  for (const [id, label] of [
    ['persona', '人设'],
    ['product-hub', '产品中心'],
    ['product-images', '产品细节图'],
    ['template-posters', '模板海报'],
    ['poster-remake', '海报复刻'],
    ['detail-page', '电商详情页'],
    ['product-position', '产品定位'],
    ['titles', '标题'],
    ['video-script', '视频脚本'],
    ['live-script', '直播脚本'],
    ['xiaohongshu', '小红书'],
    ['wechat-article', '公众号'],
    ['moments', '朋友圈'],
    ['voice', '配音'],
    ['digital-human', '数字人'],
    ['extension', '采集'],
    ['account', '账号'],
    ['membership', '会员'],
  ]) {
    await page.locator(`a[href="/workbench/${id}"]`).first().click()
    await page.waitForURL(`**/workbench/${id}`)
    await page.waitForSelector(`[data-lw-reference-page="${id}"]`, { timeout: 15_000 })
    await page.waitForFunction(() => {
      const main = document.querySelector('[data-lw-reference-page]')
      return main && main.textContent && main.textContent.trim().length > 80
    }, null, { timeout: 15_000 })
    const hasStub = await page.locator('.lw-ref-stub').count()
    const textLength = (await page.locator(`[data-lw-reference-page="${id}"]`).innerText()).length
    result.pages.push({ id, label, hasStub, textLength })
    if (id !== 'detail-page') await page.screenshot({ path: resolve(outDir, `page-${id}.png`), fullPage: false })
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('a[href="/workbench/persona"]').first().click().catch(() => {})
  await page.waitForTimeout(250)
  await page.screenshot({ path: resolve(outDir, '03-narrow.png'), fullPage: false })
  result.checks.push(`url=${new URL(page.url()).pathname}`)
  result.consoleErrors = consoleErrors
  result.pageErrors = pageErrors
  result.externalRequests = externalRequests
  console.log(JSON.stringify(result, null, 2))
  if (pageErrors.length || consoleErrors.length || externalRequests.length || result.pages.length !== 18 || result.pages.some((p) => p.hasStub)) process.exitCode = 1
} finally {
  await browser.close()
}
