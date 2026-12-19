/**
 * P1.1 显式首启/onboarding 集成测试（真实官方 Web + 全新无头浏览器上下文）。
 * 运行：
 *   node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/native/onboarding-overlay.integration.ts
 *
 * 验证两件事：
 * 1. 无 overlay 的全新隔离 HOME + 全新浏览器会出现官方「预览版说明」，确认后接着出现「开始使用」（登录/API Key）引导；
 * 2. 传入 tests/local/native/fixtures/onboarding-suppress.patch.yml（credentialOnboarding=false、
 *    welcomeNoticeVersion='2026-09-28.1'）后，同样全新环境下两个官方引导都不出现，原生工作台直接可用。
 * 本机没有可用 Chromium/Edge 时显式跳过（t.skip），不访问网络、不调用模型。
 */
import assert from 'node:assert/strict'
import { existsSync, rmSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { chromium } from 'playwright-core'
import { startOfficialHost } from '../../../server/native/index.ts'

const repoRoot = resolve(process.cwd())
const runRoot = resolve(repoRoot, '.verify', 'p1-native', `onboarding-${process.pid}-${randomUUID().slice(0, 8)}`)
const onboardingPatch = resolve(repoRoot, 'tests/local/native/fixtures/onboarding-suppress.patch.yml')
const browserCandidates = [
  process.env.CHROME_PATH,
  process.env.EDGE_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter((candidate): candidate is string => typeof candidate === 'string' && candidate !== '')
const browserExecutable = browserCandidates.find((candidate) => existsSync(candidate))

process.on('exit', () => {
  try {
    rmSync(runRoot, { recursive: true, force: true })
  } catch {
    // best effort for its own temp root only
  }
})

const DIALOG_SELECTOR = '[role="dialog"], dialog, [aria-modal="true"]'
const PREVIEW_NOTICE = /预览版说明|Preview Notice/
const GET_STARTED = /开始使用|登录 DeepSeek 账号|添加 API Key|Sign in to DeepSeek|Add an API key|Get started/i

async function openFreshPage(browser: Awaited<ReturnType<typeof chromium.launch>>, loginUrl: string) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'zh-CN' })
  const page = await context.newPage()
  try {
    await page.goto(loginUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 })
  } catch {
    await context.close()
    throw new Error('Navigation to the official login URL failed')
  }
  await page.waitForTimeout(5_000)
  return { context, page }
}

async function dialogTexts(page: import('playwright-core').Page): Promise<string[]> {
  const dialogs = await page.locator(DIALOG_SELECTOR).all()
  const texts: string[] = []
  for (const dialog of dialogs) texts.push(await dialog.innerText())
  return texts
}

test('first run: official preview notice + sign-in onboarding appear without overlay and are suppressed by the L0 overlay', async (t) => {
  if (browserExecutable === undefined) {
    t.skip('No local Chromium/Edge executable found for the onboarding browser check.')
    return
  }
  rmSync(runRoot, { recursive: true, force: true })
  const browser = await chromium.launch({ executablePath: browserExecutable, headless: true })
  const hosts: Array<Awaited<ReturnType<typeof startOfficialHost>>> = []
  try {
    // Baseline: fresh empty HOME, no patches, fresh browser state.
    const baselineHome = join(runRoot, 'baseline', 'dsh-home')
    const baselineWorkspace = join(runRoot, 'baseline', 'workspace')
    const baseline = await startOfficialHost({ repoRoot, dshHome: baselineHome, workspaceDir: baselineWorkspace })
    hosts.push(baseline)
    {
      const { context, page } = await openFreshPage(browser, baseline.loginUrl)
      try {
        assert.equal(page.url().includes('token'), false, 'login URL credential must be exchanged and removed from address')
        const texts = await dialogTexts(page)
        assert.ok(texts.some((text) => PREVIEW_NOTICE.test(text)), `expected the official preview notice dialog, got ${JSON.stringify(texts.map((text) => text.slice(0, 80)))}`)
        const continueButton = page.getByRole('button', { name: /^(继续|Continue)$/u })
        assert.ok(await continueButton.count() > 0, 'preview notice must expose its acknowledge button')
        await continueButton.first().click()
        await page.waitForTimeout(2_500)
        const after = await dialogTexts(page)
        assert.ok(after.some((text) => GET_STARTED.test(text)), `expected the official sign-in/API-key onboarding after acknowledging the notice, got ${JSON.stringify(after.map((text) => text.slice(0, 80)))}`)
      } finally {
        await context.close()
      }
      const stopped = await baseline.stop({ graceMs: 2000 })
      assert.equal(stopped.stopped, true)
    }

    // Suppressed: fresh empty HOME + explicit test overlay fixture, fresh browser state.
    const suppressedHome = join(runRoot, 'suppressed', 'dsh-home')
    const suppressedWorkspace = join(runRoot, 'suppressed', 'workspace')
    const suppressed = await startOfficialHost({
      repoRoot,
      dshHome: suppressedHome,
      workspaceDir: suppressedWorkspace,
      patches: [onboardingPatch],
    })
    hosts.push(suppressed)
    {
      const { context, page } = await openFreshPage(browser, suppressed.loginUrl)
      try {
        assert.equal(page.url().includes('token'), false, 'login URL credential must be exchanged and removed from address')
        const texts = await dialogTexts(page)
        assert.deepEqual(texts, [], `L0 overlay must suppress both official onboarding dialogs, got ${JSON.stringify(texts.map((text) => text.slice(0, 80)))}`)
        const body = await page.locator('body').innerText()
        assert.ok(body.length > 100, 'native UI must render content with the overlays applied')
        assert.equal(PREVIEW_NOTICE.test(body), false)
        assert.ok(/新会话|New session|工作区|Workspace/u.test(body), 'native workbench shell should be visible immediately')
      } finally {
        await context.close()
      }
      const stopped = await suppressed.stop({ graceMs: 2000 })
      assert.equal(stopped.stopped, true)
    }
  } finally {
    await browser.close().catch(() => {})
    for (const host of hosts) {
      if (!host.exited) await host.stop({ graceMs: 2000 }).catch(() => {})
    }
  }
})
