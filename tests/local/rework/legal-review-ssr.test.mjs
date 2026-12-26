/**
 * 合规审核 SSR 与源码边界保护（纯 Node + react-dom/server；无浏览器/真实模型）。
 * 验证关键控件来自 public workbench-ui、无原生 select/window.confirm、单一待确认动作与样式边界。
 * Run: node --experimental-strip-types --test tests/local/rework/legal-review-ssr.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { sample } from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/model.ts'
import { reviewEngine } from '../../../plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/review-engine.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..', '..', '..')
const legalDir = 'plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review'
const requireFromRepo = createRequire(join(repoRoot, 'package.json'))
const React = requireFromRepo('react')
const { renderToStaticMarkup } = requireFromRepo('react-dom/server')
const h = React.createElement

const iconNames = [
  'IconCheckOutlineRegular',
  'IconChevronDownOutlineRegular',
  'IconChevronLeftOutlineRegular',
  'IconChevronRightOutlineRegular',
  'IconCloseOutlineRegular',
  'IconInfoOutlineRegular',
  'IconSearchOutlineRegular',
  'IconWarningOutlineRegular',
]
const primitivesSource = [
  "import * as React from 'react'",
  'const h = React.createElement',
  "const icon = (name) => function Icon(props) { return h('span', { 'data-stub-icon': name, className: props && props.className, 'aria-hidden': 'true' }) }",
  ...iconNames.map((name) => `export const ${name} = icon(${JSON.stringify(name)})`),
  "export function Tooltip(props) { return h('span', { 'data-stub-tooltip': props.label }, props.children) }",
  'export function Modal(props) {',
  "  if (!props.open) return null",
  "  return h('div', { 'data-stub-modal': 'open', 'data-modal-title': props.title, className: props.className }, h('h2', null, props.title), props.children, props.footer || null)",
  '}',
].join('\n')

const primitivesStub = {
  name: 'legal-review-ssr-primitives',
  setup(buildApi) {
    buildApi.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({
      path: 'primitives',
      namespace: 'legal-review-ssr',
    }))
    buildApi.onLoad({ filter: /.*/, namespace: 'legal-review-ssr' }, () => ({
      contents: primitivesSource,
      loader: 'js',
      resolveDir: repoRoot,
    }))
  },
}

async function loadModule(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    plugins: [primitivesStub],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(requireFromRepo, module, module.exports)
  return module.exports
}

const entry = await loadModule(`${legalDir}/index.tsx`)
const settingsModule = await loadModule(`${legalDir}/ReviewSettings.tsx`)
const revisionModule = await loadModule(`${legalDir}/RevisionPanel.tsx`)

const render = (element) => renderToStaticMarkup(element)
const buttonTags = (html) => html.match(/<button\b[^>]*>/g) ?? []

test('SSR 入口：关键控件来自公共库，无原生 select，初始状态保留全部既有钩子', () => {
  let called = 0
  const html = render(h(entry.LocalReview, { hidden: false, openReview: () => { called += 1 } }))
  assert.equal(called, 0, '本地初筛/SSR 不自动发起 AI 复核')
  assert.equal(html.includes('dept-review'), false, '不再自带 .dept-review 第二套外壳/皮肤')
  assert.ok(html.includes('data-local-review'), '内容根保留 data 钩子，hidden 由父组件控制')
  assert.equal(/<h1[\s>]/.test(html), false, 'LocalReview 不再渲染 h1（标题归外层 RestoredHeader）')
  assert.ok(html.includes('待审文案') && html.includes('发布信息'))
  assert.ok(html.includes('提交文案') && html.includes('检查与修改') && html.includes('复检与导出'), 'StudioSteps 静态步骤展示')
  assert.ok(html.includes('class="wb-btn'))
  assert.ok(html.includes('wb-input__el'))
  assert.ok(html.includes('wb-textarea'))
  assert.ok(html.includes('role="combobox"'))
  assert.ok(html.includes('wb-checkbox'))
  assert.ok(html.includes('<fieldset') && html.includes('id="platforms"'), '平台多选为 CheckboxGroup fieldset')
  assert.ok(html.includes('发布到哪里？可多选'))
  assert.equal(/<select[\s>]|<option[\s>]/.test(html), false, '无原生 select/option')
  for (const id of ['title', 'body', 'notes', 'medical', 'format', 'purpose', 'start', 'tea', 'vitamin', 'course', 'clear', 'import', 'platforms-0', 'platforms-1', 'platforms-2', 'dept-scope-platformCheck', 'dept-scope-adCheck']) {
    assert.ok(html.includes(`id="${id}"`), `保留既有控件钩子 #${id}`)
  }
  assert.equal((html.match(/id="file"/g) ?? []).length, 1)
  assert.ok(/<input[^>]*type="file"[^>]*id="file"[^>]*hidden/.test(html), '保留隐藏原生文件选择器例外')
  assert.equal(html.includes('id="toast"'), false, '无自绘 toast')
  assert.equal(html.includes('data-stub-modal="open"'), false, '初始不弹确认框')
  assert.equal(buttonTags(html).every((tag) => /wb-(btn|select)/.test(tag)), true, '所有按钮使用公共 Button/Select')
})

test('SSR 设置：六个 Checkbox 受控、Select 为公共 combobox、法定类别按条件渲染', () => {
  const initialForm = sample(0)
  const initialEngine = reviewEngine(initialForm, 0)
  const html = render(h(settingsModule.ReviewSettings, {
    form: initialForm,
    update: () => {},
    engine: initialEngine,
    start: () => {},
  }))
  assert.equal((html.match(/type="checkbox"/g) ?? []).length, 6, '平台 3 + 审核范围 2 + 大健康专项 1')
  assert.ok(/<input[^>]*id="dept-scope-platformCheck"[^>]*checked=""/.test(html))
  assert.ok(/<input[^>]*id="dept-scope-adCheck"[^>]*checked=""/.test(html))
  assert.ok(/<input[^>]*id="medical"[^>]*checked=""/.test(html))
  assert.ok(html.includes('class="wb-checkbox__input"'))
  assert.ok(html.includes('role="combobox"'))
  assert.ok(html.includes('id="format"') && html.includes('id="purpose"') && html.includes('id="category"'))
  assert.equal(html.includes('id="legal"'), false, '普通食品不显示法定类别选择')
  assert.equal(/<select[\s>]|<option[\s>]/.test(html), false)
  assert.equal(html.includes('class="opt"'), false, '不保留旧 .opt 自定义复选框包装')
  assert.equal(buttonTags(html).every((tag) => /wb-(btn|select)/.test(tag)), true, '设置区按钮全部为公共 Button/Select')

  const legalForm = { ...initialForm, category: '药食同源食品', legal: '普通食品' }
  const legalHtml = render(h(settingsModule.ReviewSettings, {
    form: legalForm,
    update: () => {},
    engine: reviewEngine(legalForm, 0),
    start: () => {},
  }))
  assert.ok(legalHtml.includes('id="legal"'))
  assert.ok(legalHtml.includes('id="category"'))
})

test('SSR 修订稿：风险句、维度筛选、替换/删除/批量/撤销/导出/转交按钮齐全且仍为受控', () => {
  const engine = reviewEngine(sample(0), 0)
  const version = { text: engine.original, undo: [], checked: false, edits: {} }
  let handedOff = null
  let pendingCalls = 0
  const props = {
    engine,
    version,
    update: () => {},
    active: 0,
    notes: sample(0).notes,
    openReview: (text) => { handedOff = text },
    notify: () => {},
    onBack: () => {},
    tabs: [
      { index: 0, label: '小红书', checked: false },
      { index: 1, label: '抖音', checked: false },
    ],
    onSelectPlatform: () => {},
    requestConfirm: () => { pendingCalls += 1 },
  }
  const html = render(h(revisionModule.RevisionPanel, props))
  assert.equal(handedOff, null, 'SSR 不自动调用 openReview')
  assert.equal(pendingCalls, 0, 'SSR 不自动打开确认框')
  assert.equal((html.match(/class="dept-issue"/g) ?? []).length, 3)
  assert.equal((html.match(/data-use="\d+"/g) ?? []).length, 3)
  assert.equal((html.match(/data-remove="\d+"/g) ?? []).length, 3)
  for (const id of ['review', 'back', 'toggle', 'edit', 'undo', 'recheck', 'bulk']) {
    assert.ok(html.includes(`id="${id}"`), `保留既有修订页钩子 #${id}`)
  }
  assert.equal(html.includes('id="report"'), false, '未复检不显示下载复检记录')
  assert.ok(readFileSync(join(repoRoot, legalDir, 'RevisionPanel.tsx'), 'utf8').includes('id="unfilter"'))
  assert.ok(html.includes('role="combobox"') === false, '修订页不重新放原生/自造下拉')
  assert.ok(html.includes('data-view="0"') && html.includes('data-view="1"'), '平台页签保留 data-view（SegmentedOption.data）')
  assert.ok(html.includes('data-group="大健康"'), '维度筛选保留 data-group（SegmentedOption.data）')
  assert.ok(/class="wb-pressable dept-risk-hit dept-risk-hit--danger"/.test(html) || /class="wb-pressable dept-risk-hit dept-risk-hit--warn"/.test(html))
  assert.ok(buttonTags(html).every((tag) => tag.includes('wb-btn') || tag.includes('wb-pressable') || tag.includes('wb-seg')), '修订页按钮全部来自公共库')
  assert.ok(readFileSync(join(repoRoot, legalDir, 'RevisionPanel.tsx'), 'utf8').includes('openReview(text)'))

  const checkedHtml = render(h(revisionModule.RevisionPanel, {
    ...props,
    version: { ...version, checked: true },
  }))
  for (const id of ['review', 'back', 'continue', 'reviewDraft', 'copy', 'export', 'report']) {
    assert.ok(checkedHtml.includes(`id="${id}"`), `复检态保留 #${id}`)
  }
  assert.ok(checkedHtml.includes('复检结果') && checkedHtml.includes('建议暂缓发布'), '标题与 Banner verdict 分别呈现')
  assert.ok(checkedHtml.includes('带入 AI 复核'))
  assert.ok(checkedHtml.includes('下载复检记录'))
  assert.ok(checkedHtml.includes('class="dept-article"'))
  assert.ok(checkedHtml.includes('大健康专项审核'))
  assert.ok(checkedHtml.includes('小红书 · 人工核对清单'))
})

test('源码契约：仅公共控件、单一待确认状态、无 confirm/fetch，文件规模合规', () => {
  const files = readdirSync(join(repoRoot, legalDir))
  const tsxFiles = files.filter((file) => file.endsWith('.tsx'))
  const tsFiles = files.filter((file) => file.endsWith('.ts'))
  const allCode = [...tsxFiles, ...tsFiles].map((file) => [file, readFileSync(join(repoRoot, legalDir, file), 'utf8')])
  const allTsx = tsxFiles.map((file) => [file, readFileSync(join(repoRoot, legalDir, file), 'utf8')])
  const sharedUiPath = '../../../../../../../../shared/workbench-ui/client/ui.tsx'

  assert.deepEqual(tsxFiles.sort(), ['ProductPicker.tsx', 'ReviewEditor.tsx', 'ReviewSettings.tsx', 'RevisionPanel.tsx', 'RiskReport.tsx', 'index.tsx'])
  for (const [file, source] of allTsx) {
    assert.ok(source.includes(sharedUiPath), `${file} imports public workbench-ui facade`)
    assert.equal(/<(select|option|textarea|button)(?=[\s>/])/.test(source), false, `${file} 无原生 select/option/textarea/button`)
    assert.equal(source.includes('window.confirm'), false, `${file} 无 window.confirm`)
    assert.equal(/(^|[^A-Za-z0-9_.])confirm\s*\(/.test(source), false, `${file} 无原生 confirm()`)
  }
  const inputTags = allTsx.flatMap(([file, source]) =>
    [...source.matchAll(/<input\b[^>]*>/g)].map((match) => [file, match[0]]),
  )
  assert.equal(inputTags.length, 1, '仅允许一个隐藏原生文件选择器')
  assert.equal(inputTags[0][0], 'ReviewEditor.tsx')
  assert.ok(inputTags[0][1].includes('type="file"') && inputTags[0][1].includes('hidden'))
  assert.ok(allTsx.find(([file]) => file === 'ReviewEditor.tsx')[1].includes('例外：隐藏原生文件选择器'))

  const combinedTsx = allTsx.map(([, source]) => source).join('\n')
  for (const name of ['Button', 'Input', 'TextArea', 'Select', 'Checkbox', 'CheckboxGroup', 'Segmented', 'Banner', 'Chip', 'EmptyState', 'NavRow', 'ConfirmDialog', 'Dialog', 'Pressable']) {
    assert.ok(new RegExp(`\\b${name}\\b`).test(combinedTsx), `uses shared ${name}`)
  }
  assert.equal(combinedTsx.includes('acquireSharedStyle'), false, '子组件不再重复注入共享样式（宿主/根层唯一 acquire）')
  assert.ok(
    readFileSync(join(repoRoot, 'plugins/workbench-brand/src/client/studios/restored/DepartmentSkillStudio.tsx'), 'utf8').includes('acquireSharedStyle'),
    '外壳层唯一 acquireSharedStyle',
  )
  assert.ok(combinedTsx.includes("from '../../shared/StudioToast.tsx'"))
  assert.ok(combinedTsx.includes('StudioToastStack'))
  assert.equal(/<div[^>]*id=["']toast["']/.test(combinedTsx), false, '不自写 toast 节点')

  const indexSource = allTsx.find(([file]) => file === 'index.tsx')[1]
  assert.equal((indexSource.match(/useState<PendingRequest \| null>/g) ?? []).length, 1, '页面控制器只有一份待确认状态')
  assert.equal((indexSource.match(/<ConfirmDialog\b/g) ?? []).length, 1, '只挂载一个受控 ConfirmDialog')
  assert.ok(indexSource.includes('open={pending !== null}'))
  assert.ok(indexSource.includes('onConfirm={confirmPending}'))
  assert.ok(indexSource.includes('onClose={cancelConfirm}'))
  assert.ok(indexSource.includes('resolveConfirmation(current, snapshot)'))
  assert.ok(indexSource.includes('confirmData') && indexSource.includes('cancelData'))

  const allSource = allCode.map(([, source]) => source).join('\n')
  assert.equal(/\b(fetch|XMLHttpRequest|WebSocket)\s*\(/.test(allSource), false, '本地初筛不发起网络/模型调用')
  for (const [file, source] of allCode) {
    const lines = source.split('\n')
    assert.ok(lines.length <= 500, `${file} 行数 ${lines.length} 应不超过 500`)
  }
  assert.equal(existsSync(join(repoRoot, legalDir, 'review.css')), false, 'review.css 已删除')
  const css = readFileSync(join(repoRoot, legalDir, 'layout.css'), 'utf8')
  assert.ok(css.split('\n').length <= 80, `layout.css 应不超过 80 行（实际 ${css.split('\n').length}）`)
  assert.ok(readFileSync(join(repoRoot, legalDir, 'rules.ts'), 'utf8').includes('buildRules'))
  assert.ok(readFileSync(join(repoRoot, legalDir, 'lexicon.ts'), 'utf8').includes('LEXICON_CATEGORIES'))
  assert.ok(readFileSync(join(repoRoot, legalDir, 'review-engine.ts'), 'utf8').includes('reviewEngine'))
})

test('样式契约：layout.css 纯布局 + token 风险标注，不覆盖公共控件', () => {
  const css = readFileSync(join(repoRoot, legalDir, 'layout.css'), 'utf8')
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, '')
  assert.equal(/^\s*(:root|html|body)\s*\{/m.test(noComments), false, '不改根元素')
  assert.equal(noComments.includes('!important'), false)
  assert.equal(noComments.includes('--review-'), false, '无私有 --review-* 色板')
  assert.equal(noComments.includes('.wb-'), false, '无 .wb-* 公共控件选择器')
  assert.equal(noComments.includes('.dept-review'), false, '无第二套外壳作用域')
  assert.equal(/(^|[\s,>+~])(button|input|select|textarea|option)(?=[\s,{.#:>+~\[]|$)/m.test(noComments), false, '不存在通用按钮/输入元素选择器')
  assert.ok(noComments.includes('.dept-risk-hit'))
  assert.ok(noComments.includes('.dept-article'))
  assert.ok(noComments.includes('var(--wb-danger)') && noComments.includes('var(--wb-warn)'), '风险标注使用 --wb-* token')
  const lines = noComments.split('\n')
  for (const [index, line] of lines.entries()) {
    if (/#[0-9a-fA-F]{3,8}\b/.test(line)) {
      assert.fail(`样式第 ${index + 1} 行存在语义令牌外的硬编码颜色：${line.trim()}`)
    }
  }
})
