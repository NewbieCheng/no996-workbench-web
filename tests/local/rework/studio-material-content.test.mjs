/**
 * Explicit material-reference content in studio prompts and restored pages.
 *
 * Offline synthetic data only: pure prompt checks make no network request; the
 * optional browser check bundles the restored studio host with an in-memory
 * adapter/storage and a synthetic `context.materials` list. No real Host,
 * MyBrain, model, storage or network is touched.
 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

import { prepareStudioAction } from '../../../plugins/workbench-brand/src/client/studios/studio-action.ts'
const buildStudioPrompt=input=>prepareStudioAction({actionId:'xiaohongshu:generate',...input}).request
const payload=text=>JSON.parse(text.split('\n')[1])

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex')

function baseInput(overrides = {}) {
  return {
    pageId: 'xiaohongshu',
    presetId: 'no996-text',
    methodId: 'xiaohongshu',
    mode: 'generate',
    form: {
      topic: '通勤保温杯',
      productRefId: '',
      productText: '',
      personaRefId: '',
      personaText: '',
      goal: '',
      platform: '',
      params: {},
    },
    product: null,
    persona: null,
    goal: 'high-open',
    goalLabel: '高点击',
    platform: '小红书',
    params: {},
    projectId: null,
    spaceId: 'space-material-test',
    ...overrides,
  }
}

/* ----------------------------- prompt content ---------------------------- */

test('materials without verified content leave buildStudioPrompt byte-identical', () => {
  const base = buildStudioPrompt(baseInput())
  const withEmptyArray = buildStudioPrompt(baseInput({ materials: [] }))
  const withNoContent = buildStudioPrompt(
    baseInput({
      materials: [
        { id: 'm1', label: '无正文素材', hint: 'SECRET_NO_CONTENT', extra: 'SECRET_EXTRA' },
        { id: 'm2', label: '空白正文', content: '  \n\t  ', sourceRel: '07-内容资产/空白.md' },
        { id: 'm3', label: '非字符串正文', content: { text: 'SECRET_OBJECT' } },
      ],
    }),
  )
  assert.equal(withEmptyArray, base)
  assert.equal(withNoContent, base)
  assert.equal(withNoContent.includes('SECRET_NO_CONTENT'), false)
  assert.equal(withNoContent.includes('SECRET_OBJECT'), false)
  assert.equal(withNoContent.includes('素材资料原文'), false)
})

test('selected material content is appended as labeled bounded sections with source/hash markers only', () => {
  const materialOne = {
    id: 'knowledge:07-内容资产/素材一.md',
    label: 'SECRET_LABEL_ONE',
    version: 'v1',
    hint: 'SECRET_HINT_ONE',
    content: '第一份素材正文。\r\n第二行保持原样。',
    sourceRel: '07-内容资产/素材一.md',
    contentHash: 'a'.repeat(64),
    extra: 'SECRET_EXTRA_ONE',
  }
  const materialTwo = {
    id: 'knowledge:07-内容资产/素材二.md',
    label: 'SECRET_LABEL_TWO',
    version: 'v2',
    hint: 'SECRET_HINT_TWO',
    content: '第二份素材正文。',
    sourceRel: '07-内容资产/素材二.md',
    contentHash: 'b'.repeat(64),
    extra: 'SECRET_EXTRA_TWO',
  }
  const prompt = buildStudioPrompt(baseInput({ materials: [materialOne, materialTwo] }))

  const {references}=payload(prompt)
  assert.equal(references.length,2)
  for (const [i,m] of [materialOne,materialTwo].entries()) {
    assert.equal(references[i].kind,'materials')
    assert.equal(references[i].content,m.content.replaceAll('\r\n','\n'))
    assert.equal(references[i].sourceRel,m.sourceRel)
    assert.equal(references[i].contentHash,m.contentHash)
  }
  for (const secret of [
    'SECRET_LABEL_ONE',
    'SECRET_LABEL_TWO',
    'SECRET_HINT_ONE',
    'SECRET_HINT_TWO',
    'SECRET_EXTRA_ONE',
    'SECRET_EXTRA_TWO',
  ]) {
    assert.equal(prompt.includes(secret), false, `material section must not inspect ${secret}`)
  }
  assert.equal(payload(prompt).input.topic,'通勤保温杯')
  assert.match(prompt,/^\/no996-studio-xiaohongshu-generate\n/)
})

test('material sections only inspect content/sourceRel/contentHash fields', () => {
  const material = { content: '只允许读取三个字段的正文' }
  for (const field of ['id', 'label', 'version', 'hint', 'extra', 'private']) {
    Object.defineProperty(material, field, {
      enumerable: true,
      get() {
        throw new Error(`buildStudioPrompt read forbidden material.${field}`)
      },
    })
  }
  // StringField extraction must not touch getters either; only the three
  // verified fields above are read and missing markers are omitted.
  const prompt = buildStudioPrompt(baseInput({ materials: [material] }))
  assert.equal(payload(prompt).references[0].content,'只允许读取三个字段的正文')
  assert.equal(prompt.includes('SECRET'), false)
})

test('material content is capped at six sections and each section is bounded/truncated with a hint', () => {
  const many = Array.from({ length: 8 }, (_, index) => ({
    id: `m${index + 1}`,
    label: `素材${index + 1}`,
    content: `素材正文-${index + 1}`,
    sourceRel: `07-内容资产/素材-${index + 1}.md`,
    contentHash: String(index + 1).repeat(64).slice(0, 64),
  }))
  // A leading content-less item must not consume one of the six content slots.
  const prompt = buildStudioPrompt(
    baseInput({
      materials: [
        { id: 'empty', label: '空素材', content: '   ' },
        ...many.slice(0,6),
      ],
    }),
  )
  for (let index = 1; index <= 6; index += 1) {
    assert.equal(payload(prompt).references[index-1].sourceRel,`07-内容资产/素材-${index}.md`)
    assert.ok(prompt.includes(`素材正文-${index}`))
  }
  assert.equal(prompt.includes('素材正文-7'), false, 'seventh content-bearing material is capped out')
  assert.equal(prompt.includes('素材正文-8'), false)
  assert.equal(payload(prompt).references.length,6)
  assert.throws(()=>buildStudioPrompt(baseInput({materials:many})),/最多引用/)

  const longContent = `开头标记\n${'甲'.repeat(7000)}结尾标记`
  const longPrompt = buildStudioPrompt(
    baseInput({
      materials: [
        {
          id: 'long',
          label: '长素材',
          content: longContent,
          sourceRel: '07-内容资产/长素材.md',
          contentHash: 'c'.repeat(64),
        },
      ],
    }),
  )
  const [longRef]=payload(longPrompt).references
  assert.equal(longRef.sourceRel,'07-内容资产/长素材.md')
  assert.equal(longRef.contentHash,'c'.repeat(64))
  assert.equal(longRef.truncated,true)
  assert.equal(longRef.originalLength,longContent.length)
  assert.ok((longPrompt.match(/甲/g) ?? []).length <= 6000)
  assert.equal(longPrompt.includes('结尾标记'), false, 'tail beyond the bound is not included')
})

/* ------------------------------ browser pages ---------------------------- */

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const requireFromRepo = createRequire(join(repoRoot, 'package.json'))

function chromiumExecutablePath() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH
  try {
    const candidate = requireFromRepo('playwright-core').chromium.executablePath()
    if (typeof candidate === 'string' && existsSync(candidate)) return candidate
    const bases = [
      process.env.PLAYWRIGHT_BROWSERS_PATH,
      join(process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local'), 'ms-playwright'),
    ].filter((value) => typeof value === 'string' && value.length > 0)
    for (const base of bases) {
      let entries = []
      try {
        entries = readdirSync(base).filter((name) => name.startsWith('chromium-')).sort().reverse()
      } catch {
        continue
      }
      for (const entry of entries) {
        for (const parts of [
          ['chrome-win64', 'chrome.exe'],
          ['chrome-win', 'headless_shell.exe'],
          ['chrome-linux', 'chrome'],
          ['chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'],
        ]) {
          const found = join(base, entry, ...parts)
          if (existsSync(found)) return found
        }
      }
    }
    return null
  } catch {
    return null
  }
}

const browserExecutable = chromiumExecutablePath()

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import * as Studio from './plugins/workbench-brand/src/client/studios/index.ts'

let root = null
const clone = (value) => value === undefined ? undefined : JSON.parse(JSON.stringify(value))

window.__configureMaterials = (options = {}) => {
  if (root) {
    root.unmount()
    root = null
  }
  const pageId = options.pageId || 'xiaohongshu'
  const calls = { submits: [], notify: [] }
  const state = { revision: 0, draft: null, history: [], runs: [] }
  if (options.seedDraft) {
    state.revision = 1
    state.draft = {
      id: pageId + ':current',
      pageId,
      projectId: null,
      title: 'material-seed',
      data: clone(options.seedDraft),
      revision: 1,
      updatedAt: Date.now(),
    }
  }
  const snapshot = () => ({
    scope: { pageId, projectId: null },
    revision: state.revision,
    draft: state.draft ? clone(state.draft) : null,
    history: clone(state.history),
    runs: clone(state.runs),
    available: true,
  })
  const storage = {
    id: 'browser-material-memory-storage',
    async snapshot() { return snapshot() },
    async saveDraft(input) {
      if (input.expectedRevision !== undefined && input.expectedRevision !== state.revision) {
        const error = new Error('草稿已更新')
        error.code = 'REQUEST_CONFLICT'
        throw error
      }
      state.revision += 1
      state.draft = {
        id: input.draftId,
        pageId,
        projectId: null,
        title: input.title,
        ...(input.summary ? { summary: input.summary } : {}),
        updatedAt: Date.now(),
        revision: state.revision,
        data: clone(input.data),
        ...(input.source ? { source: clone(input.source) } : {}),
      }
      return snapshot()
    },
    async saveVersion(input) {
      state.revision += 1
      state.history.unshift({
        id: 'version-' + state.revision,
        pageId,
        projectId: null,
        title: input.title,
        ...(input.summary ? { summary: input.summary } : {}),
        savedAt: Date.now(),
        updatedAt: Date.now(),
        revision: state.revision,
        data: clone(input.data),
        ...(input.source ? { source: clone(input.source) } : {}),
      })
      return snapshot()
    },
    async deleteVersion(input) {
      state.history = state.history.filter((item) => item.id !== input.id)
      state.revision += 1
      return snapshot()
    },
    async clearHistory() {
      state.history = []
      state.revision += 1
      return snapshot()
    },
    async saveRun(input) {
      const index = state.runs.findIndex((item) => item.runId === input.run.runId)
      if (index === -1) state.runs.unshift(clone(input.run))
      else state.runs[index] = { ...state.runs[index], ...clone(input.run) }
      return snapshot()
    },
  }
  const adapter = {
    id: 'browser-material-fake-adapter',
    status: () => ({ state: 'ready' }),
    async submit(input) {
      calls.submits.push(clone(input))
      return clone(options.outcome || {
        status: 'completed',
        text: '## 定位\\n合成结果正文',
        items: [{ id: 'synthetic-1', text: '合成结果正文' }],
      })
    },
  }
  const actions = {
    notify: (message, tone) => calls.notify.push({ message, tone }),
    bringToConversation: async () => true,
    openSession: () => true,
    referenceResult: async () => 'referenced',
  }
  const context = {
    spaceId: 'browser-material-space',
    projectId: null,
    products: options.products || [{ id: 'p1', label: '合成产品', version: 'v1' }],
    personas: options.personas || [{ id: 'r1', label: '合成人设', version: 'v2' }],
    materials: options.materials || [],
    prefill: options.prefill || {},
    execution: adapter,
    studioStorage: storage,
  }
  window.__materialTest = { calls, state, pageId }
  root = createRoot(document.getElementById('root'))
  root.render(React.createElement(Studio.StudioHost, { pageId, context, actions }))
}

window.__unmountMaterials = () => {
  if (root) {
    root.unmount()
    root = null
  }
}
`

test(
  'restored xiaohongshu/wechat/position/visual execution inputs forward only selected material refs with verified content',
  { skip: browserExecutable ? false : 'no local Chromium executable available' },
  async () => {
    const m1Content = '# 素材一\n已验证的素材一正文，含事实与卖点。'
    const m2Content = '# 素材二\n已验证的素材二正文。'
    const materials = [
      {
        id: 'm1',
        label: '合成素材一',
        version: 'v1',
        hint: 'm1 hint',
        content: m1Content,
        contentHash: sha256(m1Content),
        sourceRel: '07-内容资产/素材一.md',
        extra: 'SECRET_MATERIAL_EXTRA',
      },
      {
        id: 'm2',
        label: '合成素材二',
        version: 'v2',
        hint: 'm2 hint',
        content: m2Content,
        contentHash: sha256(m2Content),
        sourceRel: '07-内容资产/素材二.md',
      },
    ]

    const bundle = await build({
      stdin: {
        contents: HARNESS_ENTRY,
        resolveDir: repoRoot,
        loader: 'tsx',
        sourcefile: 'studio-material-content-harness.tsx',
      },
      bundle: true,
      write: false,
      format: 'iife',
      platform: 'browser',
      target: 'es2020',
      jsx: 'automatic',
      loader: { '.css': 'text' },
      define: { 'process.env.NODE_ENV': '"production"' },
      logLevel: 'silent',
    })
    const { chromium } = await import('playwright-core')
    const browser = await chromium.launch({
      executablePath: browserExecutable,
      headless: true,
      args: ['--no-sandbox'],
    })
    const page = await browser.newPage({ viewport: { width: 1500, height: 1050 } })
    const pageErrors = []
    page.on('pageerror', (error) => pageErrors.push(String(error)))
    try {
      await page.setContent('<!doctype html><html><body><div id="root"></div></body></html>')
      await page.addScriptTag({ content: bundle.outputFiles[0].text })
      await page.waitForFunction(() => typeof window.__configureMaterials === 'function')

      const submitOnce = async (configureOptions, action) => {
        await page.evaluate((options) => window.__configureMaterials(options), configureOptions)
        await action()
        await page.waitForFunction(
          () => window.__materialTest && window.__materialTest.calls.submits.length > 0,
          null,
          { timeout: 8000 },
        )
        return await page.evaluate(() => window.__materialTest.calls.submits[0])
      }

      /* xiaohongshu: hydrated selection m1 only; m2 is not passed. */
      const xhsInput = await submitOnce(
        {
          pageId: 'xiaohongshu',
          materials,
          seedDraft: {
            topic: '通勤保温杯',
            materialRefIds: ['m1'],
            productRefId: 'p1',
            personaRefId: 'r1',
            content: 'seed body',
          },
          prefill: { topic: '通勤保温杯' },
        },
        async () => {
          await page.waitForSelector('[data-studio-action="generate"]:visible')
          await page.waitForFunction(() => {
            const button = [...document.querySelectorAll('[data-studio-action="generate"]')]
              .find((element) => element.offsetParent !== null)
            return Boolean(button) && !button.disabled
          })
          await page.locator('[data-studio-action="generate"]:visible').first().click()
        },
      )
      assert.equal(xhsInput.pageId, 'xiaohongshu')
      assert.deepEqual(xhsInput.materials, [materials[0]], 'xhs forwards only selected material ref object')
      assert.equal(xhsInput.materials[0].content, m1Content)
      assert.equal(xhsInput.materials.some((item) => item.id === 'm2'), false)

      /* No selected material keeps the legacy execution input shape unchanged. */
      const noMaterialInput = await submitOnce(
        {
          pageId: 'xiaohongshu',
          materials,
          seedDraft: {
            topic: '无素材主题',
            materialRefIds: [],
            productRefId: 'p1',
            personaRefId: 'r1',
            content: 'seed body',
          },
          prefill: { topic: '无素材主题' },
        },
        async () => {
          await page.waitForSelector('[data-studio-action="generate"]:visible')
          await page.waitForFunction(() => {
            const button = [...document.querySelectorAll('[data-studio-action="generate"]')]
              .find((element) => element.offsetParent !== null)
            return Boolean(button) && !button.disabled
          })
          await page.locator('[data-studio-action="generate"]:visible').first().click()
        },
      )
      assert.equal(noMaterialInput.pageId, 'xiaohongshu')
      assert.equal(Object.hasOwn(noMaterialInput, 'materials'), false)

      /* wechat: hydrated selection m2 only; m1 is not passed. */
      const wechatInput = await submitOnce(
        {
          pageId: 'wechat-article',
          materials,
          seedDraft: {
            topic: '公众号主题',
            materialRefIds: ['m2'],
            productRefId: 'p1',
            personaRefId: 'r1',
            content: 'seed body',
          },
          prefill: { topic: '公众号主题' },
        },
        async () => {
          await page.waitForSelector('[data-studio-action="generate"]:visible')
          await page.waitForFunction(() => {
            const button = [...document.querySelectorAll('[data-studio-action="generate"]')]
              .find((element) => element.offsetParent !== null)
            return Boolean(button) && !button.disabled
          })
          await page.locator('[data-studio-action="generate"]:visible').first().click()
        },
      )
      assert.equal(wechatInput.pageId, 'wechat-article')
      assert.deepEqual(wechatInput.materials, [materials[1]], 'wechat forwards only selected material ref object')
      assert.equal(wechatInput.materials[0].content, m2Content)
      assert.equal(wechatInput.materials.some((item) => item.id === 'm1'), false)

      /* position: both materials default to selected; cancel m2 before generating. */
      const positionInput = await submitOnce(
        {
          pageId: 'position',
          materials,
          prefill: { productRefId: 'p1' },
        },
        async () => {
          await page.waitForSelector('[data-restored-page="position"]')
          await page.fill('input[placeholder="请选择或填写产品类型"]', '茶叶礼盒')
          await page.fill('input[placeholder^="规格 / 版本 / 套餐"]', '基础版')
          await page.fill('input[placeholder^="价格与收费方式"]', '2980 元 / 期')
          await page.locator('.pp-disclose summary').first().click()
          const cancelSecond = page.locator('.pp-material-item__btn', { hasText: '取消引用' }).nth(1)
          await cancelSecond.click()
          await page.waitForFunction(() => {
            const button = document.querySelector('[aria-label="分析并生成定位报告"]')
            return Boolean(button) && !button.disabled
          })
          await page.click('[aria-label="分析并生成定位报告"]')
        },
      )
      assert.equal(positionInput.pageId, 'position')
      assert.deepEqual(positionInput.materials, [materials[0]], 'position forwards only still-selected refs')
      assert.equal(positionInput.materials[0].content, m1Content)
      assert.equal(positionInput.materials.some((item) => item.id === 'm2'), false)
      assert.equal(positionInput.actionId,'position:generate')
      assert.equal(JSON.parse(buildStudioPrompt({...positionInput,actionId:'position:generate'}).split('\n')[1]).references.at(-1).content,m1Content)

      /* visual product-images: select only the first material chip via the UI. */
      const visualInput = await submitOnce(
        {
          pageId: 'product-images',
          materials,
          prefill: { productRefId: 'p1', productText: '合成哑光陶瓷杯', goal: 'hero' },
        },
        async () => {
          await page.waitForSelector('[data-studio-page="product-images"]')
          await page.locator('.rv-chip', { hasText: '+ 合成素材一' }).click()
          await page.click('button:has-text("生成文字方案")')
        },
      )
      assert.equal(visualInput.pageId, 'product-images')
      assert.deepEqual(visualInput.materials, [materials[0]], 'visual page forwards only its selected material ref')
      assert.equal(visualInput.materials[0].content, m1Content)
      assert.equal(visualInput.materials.some((item) => item.id === 'm2'), false)

      assert.deepEqual(pageErrors, [], 'no runtime page errors during synthetic material flows')
    } finally {
      await browser.close()
    }
  },
)
