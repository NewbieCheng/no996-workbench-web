/**
 * J2: script-lab controlled view extraction guard.
 *
 * Covers three layers with synthetic local data only:
 *  1. SSR of each controlled view and both exported pages.
 *  2. Controlled callback wiring by invoking the pure view functions directly.
 *  3. Headless Chrome behavior through the real exported pages after the split.
 *
 * No model, network, host storage or real conversation is involved.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { dirname, resolve } from 'node:path'
import test, { after, before } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { visualUiStub } from './visual-ui-stub.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const RESTORED_DIR = 'plugins/workbench-brand/src/client/studios/restored'
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const CHROME_PATH = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'

async function loadModules() {
  const exports = [
    `export * as model from './${RESTORED_DIR}/script-lab/model.ts'`,
    `export * as studio from './${RESTORED_DIR}/script-lab.tsx'`,
    `export * as notice from './${RESTORED_DIR}/script-lab/views/notice.tsx'`,
    `export * as sidePager from './${RESTORED_DIR}/script-lab/views/side-pager.tsx'`,
    `export * as processPanel from './${RESTORED_DIR}/script-lab/views/process-panel.tsx'`,
    `export * as pageHeader from './${RESTORED_DIR}/script-lab/views/page-header.tsx'`,
    `export * as inputForm from './${RESTORED_DIR}/script-lab/views/input-form.tsx'`,
    `export * as advancedFields from './${RESTORED_DIR}/script-lab/views/advanced-fields.tsx'`,
    `export * as liveProducts from './${RESTORED_DIR}/script-lab/views/live-products.tsx'`,
    `export * as videoResult from './${RESTORED_DIR}/script-lab/views/video-result.tsx'`,
    `export * as liveResult from './${RESTORED_DIR}/script-lab/views/live-result.tsx'`,
    `export * as videoWorkspace from './${RESTORED_DIR}/script-lab/views/video-workspace.tsx'`,
    `export * as liveWorkspace from './${RESTORED_DIR}/script-lab/views/live-workspace.tsx'`,
    `export * as editableText from './${RESTORED_DIR}/script-lab/views/editable-text.tsx'`,
    "export * as ui from './shared/workbench-ui/client/ui.tsx'",
  ].join('\n')
  const result = await build({
    stdin: {
      contents: exports,
      resolveDir: repoRoot,
      loader: 'ts',
      sourcefile: 'script-lab-views-barrel.ts',
    },
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    plugins: [visualUiStub()],
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const loaded = await loadModules()
const { model, studio, notice, sidePager, processPanel, pageHeader, inputForm, advancedFields, liveProducts, videoResult, liveResult, videoWorkspace, liveWorkspace, editableText, ui } = loaded
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props))
const plain = (html) => html.replaceAll('<!-- -->', '')
const noop = () => {}
const spy = () => {
  const calls = []
  const fn = (...args) => {
    calls.push(args)
  }
  fn.calls = calls
  return fn
}

function collect(root) {
  const out = []
  const visit = (node) => {
    if (node == null || typeof node === 'boolean') return
    if (Array.isArray(node)) {
      node.forEach(visit)
      return
    }
    if (typeof node !== 'object' || !node.$$typeof) return
    out.push(node)
    if (node.props) visit(node.props.children)
  }
  visit(root)
  return out
}

function flattenText(node) {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(flattenText).join('')
  if (typeof node === 'object' && node.props) return flattenText(node.props.children)
  return ''
}

const normText = (value) => value.replace(/\s+/g, ' ').trim()
const textOf = (element) => normText(flattenText(element.props?.children))
const buttons = (root) => collect(root).flatMap((el) => {
  if (el.type === ui.Segmented) {
    return el.props.options.map((option) => ({
      type: 'button',
      props: {
        children: option.label,
        onClick: () => el.props.onChange(option.value),
      },
    }))
  }
  return el.type === 'button' || el.type === ui.Button || el.type === ui.Pressable ? [el] : []
})
const buttonByText = (root, text) => {
  const matches = buttons(root).filter((el) => textOf(el) === text)
  assert.ok(matches.length > 0, `button not found: ${text} (have: ${buttons(root).map(textOf).join(' | ')})`)
  return matches[0]
}
const buttonByTextPart = (root, part) => {
  const matches = buttons(root).filter((el) => textOf(el).includes(part))
  assert.ok(matches.length > 0, `button with text part not found: ${part}`)
  return matches[0]
}
const byAria = (root, label) => {
  const matches = collect(root).filter((el) => el.props?.['aria-label'] === label)
  assert.ok(matches.length > 0, `element with aria-label not found: ${label}`)
  return matches[0]
}
const byEditable = (root, ariaLabel) => {
  const matches = collect(root).filter((el) => el.props?.ariaLabel === ariaLabel && typeof el.props?.onCommit === 'function')
  assert.ok(matches.length > 0, `editable not found: ${ariaLabel}`)
  return matches[0]
}
const click = (element, extra = {}) => {
  let stopped = false
  let prevented = false
  element.props.onClick?.({
    stopPropagation: () => { stopped = true },
    preventDefault: () => { prevented = true },
    ...extra,
  })
  return { stopped, prevented }
}

const videoConfig = model.createInitialConfig('video', undefined)
const liveConfig = model.createInitialConfig('live', undefined)
const videoSegments = [
  { id: 'v1', name: '第一镜', purpose: '提出问题', spoken: '第一句口播', visual: '展示产品' },
  { id: 'v2', name: '第二镜', purpose: '', spoken: '第二句口播', visual: '' },
]
const liveSegments = [
  { id: 'l1', name: '开场', purpose: '暖场', spoken: '口播一', action: '动作一' },
  { id: 'l2', name: '介绍', purpose: '讲卖点', spoken: '口播二', action: '' },
  { id: 'l3', name: '收尾', purpose: '', spoken: '口播三', action: '动作三' },
]

/* ------------------------------------------------------------------ */
/* Source boundaries                                                   */
/* ------------------------------------------------------------------ */

test('views stay controlled and the entry keeps lifecycle and exports', () => {
  const viewsDir = `${RESTORED_DIR}/script-lab/views`
  const files = readdirSync(resolve(repoRoot, viewsDir)).sort()
  for (const expected of [
    'advanced-fields.tsx', 'editable-text.tsx', 'input-form.tsx', 'live-products.tsx',
    'live-result.tsx', 'live-workspace.tsx', 'notice.tsx', 'page-header.tsx',
    'process-panel.tsx', 'section-hint.ts', 'side-pager.tsx', 'video-result.tsx', 'video-workspace.tsx',
  ]) {
    assert.ok(files.includes(expected), `missing view module ${expected}`)
  }
  for (const file of files.filter((name) => name.endsWith('.ts') || name.endsWith('.tsx'))) {
    const source = read(`${viewsDir}/${file}`)
    for (const forbidden of [
      'localStorage', 'sessionStorage', 'indexedDB', 'document.cookie', 'studioStorage',
      'useStudioHistory', 'submitStudioAction', 'notify(', 'fetch(', 'XMLHttpRequest',
      'window.confirm', 'dangerouslySetInnerHTML', '.innerHTML', 'showModal(',
    ]) {
      assert.equal(source.includes(forbidden), false, `${file} must not use ${forbidden}`)
    }
    if (file === 'editable-text.tsx') {
      assert.equal(/\buseState\b/.test(source), false, 'EditableText keeps only DOM focus sync, no state')
    } else {
      assert.equal(
        /\b(useState|useEffect|useMemo|useRef|useCallback|useId|useReducer|useContext)\b/.test(source),
        false,
        `${file} must stay controlled without React state or effects`,
      )
    }
  }

  const entry = read(`${RESTORED_DIR}/script-lab.tsx`)
  for (const token of [
    'export function RestoredVideoScriptStudio',
    'export function RestoredLiveScriptStudio',
    "from './script-lab/hooks/use-script-persistence.ts'",
    "from './script-lab/hooks/use-video-script-execution.ts'",
    "from './script-lab/hooks/use-live-script-execution.ts'",
    "from './script-lab/views/input-form.tsx'",
    "from './script-lab/workspaces/video-workspace.tsx'",
    "from './script-lab/workspaces/live-workspace.tsx'",
    '<RestoredRoot',
    '<StudioActionBar',
  ]) {
    assert.ok(entry.includes(token), `entry missing ${token}`)
  }
  const persistenceHook = read(`${RESTORED_DIR}/script-lab/hooks/use-script-persistence.ts`)
  for (const token of ['useScriptPersistence', 'useStudioHistory', 'saveCurrentVersion', 'handleReference', 'handleClearHistory']) {
    assert.ok(persistenceHook.includes(token), `persistence hook missing ${token}`)
  }
  const videoExecution = read(`${RESTORED_DIR}/script-lab/hooks/use-video-script-execution.ts`)
  for (const token of ['submitStudioAction(adapter, input', 'runVideoTask', 'runVideoBreakdown', 'handleHandoff']) {
    assert.ok(videoExecution.includes(token), `video execution hook missing ${token}`)
  }
  const liveExecution = read(`${RESTORED_DIR}/script-lab/hooks/use-live-script-execution.ts`)
  for (const token of ['submitStudioAction(adapter, input', 'runLiveTask', 'handleHandoff']) {
    assert.ok(liveExecution.includes(token), `live execution hook missing ${token}`)
  }
  const pageHeader = read(`${RESTORED_DIR}/script-lab/views/page-header.tsx`)
  assert.ok(pageHeader.includes('<RestoredHeader'), 'page header view owns the shared header shell')
  const videoWorkspace = read(`${RESTORED_DIR}/script-lab/workspaces/video-workspace.tsx`)
  assert.ok(videoWorkspace.includes('<RestoredColumnDivider'), 'video workspace owns the preview divider')
  const liveWorkspace = read(`${RESTORED_DIR}/script-lab/workspaces/live-workspace.tsx`)
  for (const token of ['<LiveTimelinePanel', '<LivePrompterPanel', '<LiveChecklistPanel']) {
    assert.ok(liveWorkspace.includes(token), `live workspace missing ${token}`)
  }
  for (const removed of [
    'function EditableText(',
    'function ProcessPanel(',
    'function ScriptInputForm(',
    'function SidePanelPager(',
    'function NoticeBar(',
    'function runVideoTask(',
    'function runLiveTask(',
    'function useScriptPersistence(',
  ]) {
    assert.equal(entry.includes(removed), false, `entry should no longer define ${removed}`)
  }
})

/* ------------------------------------------------------------------ */
/* SSR of controlled presentation components                           */
/* ------------------------------------------------------------------ */

test('notice, run notice, pager, process panel and header tabs SSR with exact roles and bounds', () => {
  assert.equal(render(notice.NoticeBar, { notice: null }), '')
  const infoHtml = render(notice.NoticeBar, { notice: { tone: 'info', text: '提示内容' } })
  assert.match(infoHtml, /class="slr-notice slr-notice--info" role="status">提示内容<\/p>/)
  const warnHtml = render(notice.NoticeBar, { notice: { tone: 'warning', text: '注意内容' } })
  assert.match(warnHtml, /class="slr-notice slr-notice--warning" role="alert">注意内容<\/p>/)

  assert.equal(render(notice.RunNotice, { runState: 'idle', message: '不会展示' }), '')
  assert.equal(render(notice.RunNotice, { runState: 'running', message: '' }), '')
  const runError = render(notice.RunNotice, { runState: 'error', message: '执行失败：示例' })
  assert.match(runError, /class="slr-notice slr-notice--error" role="alert" aria-live="polite"/)
  assert.match(runError, />执行失败：示例<\/p>/)
  assert.match(render(notice.RunNotice, { runState: 'done', message: '完成' }), /slr-notice--ok/)
  assert.match(render(notice.RunNotice, { runState: 'pending', message: '等待' }), /slr-notice--warning/)
  assert.match(render(notice.RunNotice, { runState: 'cancelled', message: '取消' }), /slr-notice--info/)

  assert.equal(render(sidePager.SidePanelPager, { page: 0, pageCount: 1, onPageChange: noop }), '')
  const pager = plain(render(sidePager.SidePanelPager, { page: 0, pageCount: 3, onPageChange: noop, className: 'slr-tl__pager' }))
  assert.match(pager, /class="slr-side-pager slr-tl__pager"/)
  assert.match(pager, /<span class="slr-side-pager__meta" aria-live="polite">1 \/ 3<\/span>/)
  const prevTag = pager.match(/<button[^>]*aria-label="上一页"[^>]*>/)?.[0] ?? ''
  const nextTag = pager.match(/<button[^>]*aria-label="下一页"[^>]*>/)?.[0] ?? ''
  assert.ok(prevTag.includes('disabled'), 'first page previous must be disabled')
  assert.equal(nextTag.includes('disabled'), false, 'first page next must be enabled')
  const lastPager = plain(render(sidePager.SidePanelPager, { page: 2, pageCount: 3, onPageChange: noop }))
  assert.match(lastPager, />3 \/ 3<\/span>/)
  assert.ok((lastPager.match(/<button[^>]*aria-label="下一页"[^>]*>/) ?.[0] ?? '').includes('disabled'))

  const processRunning = plain(render(processPanel.ProcessPanel, { mode: 'video', phase: 'running', originAi: false }))
  assert.match(processRunning, /创作过程/)
  assert.match(processRunning, /slr-process__badge">执行中</)
  assert.equal((processRunning.match(/class="slr-process__step"/g) || []).length, 0)
  assert.match(processRunning, /执行中；尚未收到可展示的步骤。/)
  assert.match(processRunning, /只展示官方执行桥回传的步骤，不伪造进度/)
  assert.match(processRunning, /本页只输出脚本文本，不生成视频成片/)
  const processAi = plain(render(processPanel.ProcessPanel, { mode: 'live', phase: 'done', originAi: true }))
  assert.match(processAi, /slr-process__badge">官方结果已回填</)
  assert.match(processAi, /本次结果已回填，但宿主没有向本页提供执行步骤快照；不伪造步骤或进度。/)
  assert.match(processAi, /不生成无依据的价格或库存，也不会自动开播/)
  const realSnapshot = {
    phase: 'running',
    message: '',
    startedAt: 1700000000000,
    finishedAt: null,
    steps: [
      { id: 's1', message: '正在创建官方会话…', phase: 'running', at: 1700000000000, source: 'bridge', seq: null },
      { id: 's2', message: '已收到工具结果', phase: 'processing', at: 1700000001000, source: 'session/events', seq: 4 },
    ],
  }
  const processReal = plain(render(processPanel.ProcessPanel, {
    mode: 'video', phase: 'running', originAi: false, runSnapshot: realSnapshot,
  }))
  assert.equal((processReal.match(/class="slr-process__step"/g) || []).length, 2)
  assert.match(processReal, /正在创建官方会话…/)
  assert.match(processReal, /已收到工具结果/)
  assert.match(processReal, /页面执行桥/)
  assert.match(processReal, /官方事件/)
  assert.match(processReal, /slr-process__badge">执行中</)
  const processReview = plain(render(processPanel.ProcessPanel, {
    mode: 'live', phase: 'pending', originAi: false, reviewing: true,
  }))
  assert.match(processReview, /slr-process__badge">等待你复核候选</)
  assert.match(processReview, /AI 结果已暂存为候选；在上方候选区核对原内容与建议后，选择采用或放弃。/)

  const workTabs = render(pageHeader.ScriptViewTabs, { view: 'work', onViewChange: noop })
  assert.match(workTabs, /class="slr-tabs" role="tablist" aria-label="页面视图"/)
  assert.match(workTabs, /class="wb-btn wb-btn--primary wb-btn--sm" role="tab" aria-selected="true"><span class="wb-btn__label">创作<\/span>/)
  assert.match(workTabs, /class="wb-btn wb-btn--secondary wb-btn--sm" role="tab" aria-selected="false"><span class="wb-btn__label">历史<\/span>/)
  const historyTabs = render(pageHeader.ScriptViewTabs, { view: 'history', onViewChange: noop })
  assert.match(historyTabs, /class="wb-btn wb-btn--primary wb-btn--sm" role="tab" aria-selected="true"><span class="wb-btn__label">历史<\/span>/)
})

test('input form SSR keeps shared video/live fields, products, reference and advanced states', () => {
  const guardConfigChange = () => { throw new Error('SSR must not invoke callbacks') }
  const baseProps = {
    mode: 'video',
    config: videoConfig,
    onConfigChange: guardConfigChange,
    advancedOpen: false,
    onToggleAdvanced: noop,
    breakdownOpen: false,
    onToggleBreakdown: noop,
    executionReady: true,
    running: false,
    handoffAvailable: true,
    canHandoff: true,
    handoffSending: false,
    onGenerate: noop,
    onCancel: noop,
    onHandoff: noop,
    onReset: noop,
  }
  const videoHtml = plain(render(inputForm.ScriptInputForm, baseProps))
  // Six-page rebuild: material-first left column; preset params folded away.
  assert.match(videoHtml, /这条视频想讲什么？/)
  assert.ok(videoHtml.includes('我的观点与素材'), 'video form missing material field')
  assert.ok(videoHtml.includes('说说你的观点、案例和想讲给谁听…'), 'video form missing material placeholder')
  for (const token of ['添加素材', '清空', '套用示例', '输入建议', '儿童保温杯', '重置', '更多设置（选填）', '结构拆解']) {
    assert.ok(videoHtml.includes(token), `video form missing ${token}`)
  }
  assert.match(videoHtml, /竖屏 9:16/)
  assert.match(videoHtml, /要推的产品或主题/)
  assert.match(videoHtml, /data-script-primary=""[^>]*aria-label="生成视频脚本"/)
  assert.match(videoHtml, /data-script-handoff=""[^>]*><span class="wb-btn__label">仅带到 AI 对话<\/span><\/button>/)
  assert.match(videoHtml, /创作目的与叙事结构（可选）/)
  assert.equal(videoHtml.includes('创作设定（可选）'), false, 'video form must not render the old preset-settings fold')
  for (const token of ['自动判断', '获客', '人设', '观点干货', '转化', '按素材决定', '短稿', '深度稿', '人群点名型']) {
    assert.ok(videoHtml.includes(token), `video form missing ${token}`)
  }
  assert.match(videoHtml, /aria-pressed="true"[^>]*>自动判断<\/button>/)
  assert.match(videoHtml, /aria-pressed="true"[^>]*>按素材决定<\/button>/)
  assert.equal(/>30秒<\/button>/.test(videoHtml), false, 'video form must not render the old duration pills')
  assert.equal(videoHtml.includes('>抖音</button>'), false, 'video form must not render the old platform pills')
  assert.equal(videoHtml.includes('租房投影仪'), false, 'video form must not render the old example-product row')
  assert.match(videoHtml, /将按 <b>自动判断<\/b>、<b>自动判断结构<\/b>、<b>按素材决定<\/b> 生成。/)
  assert.match(videoHtml, /目标字数约 <b>250<\/b> 字/)
  assert.equal(videoHtml.includes('本场商品（手写清单）'), false)
  assert.equal(videoHtml.includes('参考稿'), false)
  assert.equal(videoHtml.includes('产品一句话介绍'), false)

  const liveHtml = plain(render(inputForm.ScriptInputForm, {
    ...baseProps,
    mode: 'live',
    config: liveConfig,
    liveProducts: [{ id: 'p1', name: '商品甲', note: '备注甲' }, { id: 'p2', name: '商品乙', note: '' }],
    onAddProduct: noop,
    onUpdateProduct: noop,
    onRemoveProduct: noop,
  }))
  assert.match(liveHtml, /直播脚本输入/)
  assert.match(liveHtml, /直播中/)
  assert.match(liveHtml, /要卖的产品或主题/)
  assert.match(liveHtml, /data-script-primary=""[^>]*aria-label="生成直播脚本"/)
  for (const token of ['5分钟', '15分钟', '30分钟', '1小时', '2小时', '流量', '成交', '淘宝']) {
    assert.ok(liveHtml.includes(token), `live form missing ${token}`)
  }
  assert.ok(liveHtml.includes('本场商品（手写清单）'))
  assert.ok(liveHtml.includes('商品甲') && liveHtml.includes('备注甲') && liveHtml.includes('商品乙'))
  assert.match(liveHtml, /添加商品/)
  assert.equal(liveHtml.includes('竖屏 9:16'), false)
  assert.equal(liveHtml.includes('宠物自动喂食器'), false)

  const referenceHtml = plain(render(inputForm.ScriptInputForm, {
    ...baseProps,
    referenceMode: true,
    advancedOpen: true,
    onBreakdown: noop,
    config: { ...videoConfig, audience: '人群', sellingPoints: '卖点', pain: '痛点', strength: 70 },
  }))
  assert.match(referenceHtml, /参考稿/)
  assert.match(referenceHtml, /参考口播全文/)
  assert.match(referenceHtml, /载入参考稿/)
  assert.match(referenceHtml, /拆解参考稿/)
  assert.match(referenceHtml, /你自己的样稿（可选）/)
  assert.match(referenceHtml, /更多设置/)
  for (const token of ['产品一句话介绍', '目标人群', '核心卖点', '用户痛点', '必须出现', '避免出现']) {
    assert.ok(referenceHtml.includes(token), `advanced form missing ${token}`)
  }
  assert.equal(referenceHtml.includes('aria-label="你自己表现好的脚本"'), false, 'reference mode moves own sample out of advanced grid')
  assert.match(referenceHtml, /转化强度（强促单）/)

  const customHtml = plain(render(inputForm.ScriptInputForm, {
    ...baseProps,
    breakdownOpen: true,
    config: { ...videoConfig, structureId: 'custom', customStructure: '开场 + 演示' },
  }))
  assert.match(customHtml, /自定义结构（用 \+ 分隔，至少 2 段，最多 7 段）/)
  assert.match(customHtml, /value="开场 \+ 演示"/)
  assert.match(customHtml, /快捷添加：/)
  assert.ok(customHtml.includes('+生活场景'))
  assert.equal(customHtml.includes('+开场'), false)
  assert.match(customHtml, /自定义结构（2 段）/)
  assert.match(customHtml, /收起结构拆解/)
  assert.equal((customHtml.match(/slr-breakdown__share">参考<\/span>/g) || []).length, 2)

  const liveAdvanced = plain(render(inputForm.ScriptInputForm, {
    ...baseProps,
    mode: 'live',
    advancedOpen: true,
    config: { ...liveConfig, interactionNodes: 4, offer: '买一送一' },
  }))
  for (const token of ['福利或优惠（只填真实的）', '互动节点数量（4 个）', '买一送一', '你自己表现好的脚本', '对标账号脚本']) {
    assert.ok(liveAdvanced.includes(token), `live advanced missing ${token}`)
  }

  const notReady = plain(render(inputForm.ScriptInputForm, {
    ...baseProps,
    executionReady: false,
    executionReason: '未配置模型',
    handoffAvailable: false,
  }))
  assert.match(notReady, /AI 执行未就绪：未配置模型/)
  assert.match(notReady, /你仍可手动添加分镜并编辑当前草稿。/)
  assert.match(notReady, /<span class="wb-btn__label">AI 执行未就绪<\/span><\/button>/)
  assert.match(notReady, /title="当前宿主未提供 AI 对话交接入口"/)

  const running = plain(render(inputForm.ScriptInputForm, { ...baseProps, running: true, handoffSending: true }))
  assert.match(running, /正在生成视频脚本…/)
  assert.match(running, /<span class="wb-btn__label">取消执行<\/span><\/button>/)
  assert.match(running, /<button[^>]*disabled=""[^>]*data-script-handoff=""[^>]*><span class="wb-btn__label">正在带入 AI 对话…<\/span><\/button>/)

  const hiddenActions = render(inputForm.ScriptInputForm, { ...baseProps, hideActions: true })
  assert.equal(hiddenActions.includes('data-script-primary'), false)
  assert.equal(hiddenActions.includes('data-script-handoff'), false)
})

test('advanced fields and live product editor SSR keep their controlled inputs and labels', () => {
  const advanced = plain(render(advancedFields.AdvancedFields, {
    mode: 'live',
    config: { ...liveConfig, offer: '买一送一', interactionNodes: 4, strength: 70 },
    onConfigChange: noop,
    strength: '强促单',
    referenceMode: true,
  }))
  for (const token of [
    '产品一句话介绍', '目标人群', '核心卖点', '用户痛点', '转化强度（强促单）',
    '福利或优惠（只填真实的）', '互动节点数量（4 个）', '必须出现', '避免出现',
    '你自己表现好的脚本', '对标账号脚本',
  ]) {
    assert.ok(advanced.includes(token), `advanced fields missing ${token}`)
  }
  const videoAdvanced = render(advancedFields.AdvancedFields, {
    mode: 'video',
    config: videoConfig,
    onConfigChange: noop,
    strength: '平衡',
    referenceMode: false,
  })
  assert.equal(videoAdvanced.includes('互动节点数量'), false)
  assert.equal(videoAdvanced.includes('福利或优惠'), false)

  const productsHtml = plain(render(liveProducts.LiveProductsEditor, {
    products: [{ id: 'p1', name: '商品甲', note: '备注甲' }],
    onAddProduct: noop,
    onUpdateProduct: noop,
    onRemoveProduct: noop,
  }))
  assert.match(productsHtml, /本场商品（手写清单）/)
  assert.match(productsHtml, /aria-label="第 1 个商品名称"[^>]*value="商品甲"/)
  assert.match(productsHtml, /aria-label="第 1 个商品备注"[^>]*value="备注甲"/)
  assert.match(productsHtml, /aria-label="删除第 1 个商品"/)
  assert.match(productsHtml, /添加商品/)
  assert.match(plain(render(liveProducts.LiveProductsEditor, { products: [], onAddProduct: noop })), /还没有商品。可手动添加本场要讲的产品。/)
})

test('result headers, breakdown, editable text and workspace views SSR in their exact order', () => {
  const outputTabs = [
    { id: 'script', label: '口播稿' },
    { id: 'storyboard', label: '分镜表' },
  ]
  const videoHeader = plain(render(videoResult.VideoResultHeader, {
    productLabel: '春茶礼盒',
    config: { ...videoConfig, product: '春茶礼盒', goal: '转化', platform: '视频号', durationSec: 120 },
    resultOrigin: 'ai',
    segmentsCount: 2,
    outputTabs,
    activeOutputTab: 'script',
    resultHint: '回填提示',
    onSelectTab: noop,
    onAddSegment: noop,
    onOpenPrompter: noop,
    onCopyAll: noop,
  }))
  assert.match(videoHeader, /role="tablist" aria-label="结果视图"/)
  assert.match(videoHeader, /aria-selected="true" class="wb-seg__item is-active">口播稿<\/button>/)
  assert.match(videoHeader, /aria-selected="false" class="wb-seg__item">分镜表<\/button>/)
  assert.match(videoHeader, /春茶礼盒/)
  assert.match(videoHeader, /目标 转化 · 平台 视频号 · 120秒/)
  assert.match(videoHeader, /AI 结果已回填/)
  assert.match(videoHeader, /2 段分镜/)
  assert.match(videoHeader, /回填提示/)
  assert.equal(videoHeader.includes('全屏提词器</span></button>'), true)

  const videoEmptyHeader = render(videoResult.VideoResultHeader, {
    productLabel: '未填写主题',
    config: videoConfig,
    resultOrigin: 'manual',
    segmentsCount: 0,
    outputTabs,
    activeOutputTab: 'script',
    resultHint: '空态提示',
    onSelectTab: noop,
    onAddSegment: noop,
    onOpenPrompter: noop,
    onCopyAll: noop,
  })
  assert.equal(videoEmptyHeader.includes('本地草稿'), true)
  assert.match(videoEmptyHeader, /disabled=""[^>]*>.*?全屏提词器/s)
  assert.equal((videoEmptyHeader.match(/slr-badge--warn/g) || []).length, 0)

  const breakdown = plain(render(videoResult.VideoBreakdownView, {
    config: {
      ...videoConfig,
      product: '主题',
      audience: '人群',
      sellingPoints: '卖点',
      pain: '痛点',
      refCompetitor: '参考正文',
    },
  }))
  assert.match(breakdown, /参考稿拆解/)
  assert.match(breakdown, /素材对照/)
  assert.match(breakdown, /人群点名型：身份、阶段与问题都明确时，直接点名人群/)
  assert.match(breakdown, /01 点名人群/)
  assert.match(breakdown, /18%/)
  assert.match(breakdown, /参考正文/)
  for (const token of ['主题', '人群', '卖点', '痛点']) assert.ok(breakdown.includes(token), `mapping missing ${token}`)
  const emptyBreakdown = plain(render(videoResult.VideoBreakdownView, { config: videoConfig }))
  assert.match(emptyBreakdown, /尚未填写参考稿/)
  assert.match(emptyBreakdown, /尚未填写自己的素材/)
  const customBreakdown = plain(render(videoResult.VideoBreakdownView, {
    config: { ...videoConfig, structureId: 'custom', customStructure: '开场 + 演示' },
  }))
  assert.match(customBreakdown, /自定义结构（2 段）/)
  assert.match(customBreakdown, /01 开场/)
  assert.match(customBreakdown, /02 演示/)

  const liveHeader = plain(render(liveResult.LiveResultHeader, {
    productLabel: '秋冬护手霜',
    config: { ...liveConfig, product: '秋冬护手霜', offer: '买一送一' },
    resultOrigin: 'ai',
    segmentsCount: 2,
    productsCount: 1,
    onAddSegment: noop,
    onOpenPrompter: noop,
    onCopyAll: noop,
  }))
  assert.match(liveHeader, /秋冬护手霜/)
  assert.match(liveHeader, /目标 成交 · 平台 抖音 · 30分钟/)
  assert.match(liveHeader, /AI 结果已回填/)
  assert.match(liveHeader, /2 个环节/)
  assert.match(liveHeader, /1 个手写商品/)
  assert.match(liveHeader, /以下脚本由官方会话返回并回填/)
  assert.match(liveHeader, /添加环节/)
  const liveEmptyHeader = plain(render(liveResult.LiveResultHeader, {
    productLabel: '未填写主题',
    config: liveConfig,
    resultOrigin: 'manual',
    segmentsCount: 0,
    productsCount: 0,
    onAddSegment: noop,
    onOpenPrompter: noop,
    onCopyAll: noop,
  }))
  assert.match(liveEmptyHeader, /本地草稿/)
  assert.match(liveEmptyHeader, /手动添加直播环节后即可编辑提词稿与控场清单/)
  assert.equal((liveEmptyHeader.match(/disabled=""/g) || []).length, 2)

  const editable = plain(render(editableText.EditableText, {
    value: '',
    onCommit: noop,
    ariaLabel: '可编辑区域',
    placeholder: '占位提示',
    className: 'custom-edit',
    singleLine: true,
  }))
  assert.match(editable, /class="slr-editable custom-edit"/)
  assert.match(editable, /contenteditable="true"/)
  assert.match(editable, /role="textbox"/)
  assert.match(editable, /aria-multiline="false"/)
  assert.match(editable, /aria-label="可编辑区域"/)
  assert.match(editable, /data-placeholder="占位提示"/)
  assert.match(editable, /data-empty=""/)
  const filledEditable = render(editableText.EditableText, { value: '已填内容', onCommit: noop, ariaLabel: '已填', singleLine: false })
  assert.match(filledEditable, /aria-multiline="true"/)
  assert.equal(filledEditable.includes('data-empty'), false)
  assert.match(filledEditable, />已填内容<\/div>/)

  const phone = plain(render(videoWorkspace.VideoPhonePreview, {
    segments: videoSegments,
    active: 1,
    playing: true,
    onSelectSegment: noop,
    onTogglePlay: noop,
  }))
  assert.match(phone, /02 · 第二镜/)
  assert.match(phone, /第二句口播/)
  assert.match(phone, /aria-pressed="true"/)
  assert.match(phone, /暂停预演/)
  assert.equal((phone.match(/aria-label="跳到第 /g) || []).length, 2)
  const phoneEmpty = plain(render(videoWorkspace.VideoPhonePreview, {
    segments: [], active: 0, playing: false, onSelectSegment: noop, onTogglePlay: noop,
  }))
  assert.match(phoneEmpty, /竖屏手机预览（暂无分镜）/)
  assert.match(phoneEmpty, /添加分镜后，这里会显示当前段口播。/)
  assert.match(phoneEmpty, /disabled=""/)

  const scriptRead = plain(render(videoWorkspace.VideoScriptRead, {
    product: '春茶礼盒',
    segments: videoSegments,
    active: 1,
    editedIds: new Set(['v2']),
    rewriteAvailable: true,
    running: false,
    onSelect: noop,
    onUpdate: noop,
    onAdd: noop,
    onCopy: noop,
    onAlternate: noop,
    onRemove: noop,
  }))
  assert.ok(scriptRead.indexOf('第一镜') < scriptRead.indexOf('第二镜'), 'script read keeps segment order')
  assert.match(scriptRead, /class="slr-script-block is-active"/)
  assert.match(scriptRead, /已手工修改/)
  assert.match(scriptRead, /aria-label="删除第 2 段"/)
  const emptyScriptRead = plain(render(videoWorkspace.VideoScriptRead, {
    product: '', segments: [], active: 0, editedIds: new Set(), rewriteAvailable: false, running: false,
    onSelect: noop, onUpdate: noop, onAdd: noop, onCopy: noop, onAlternate: noop, onRemove: noop,
  }))
  assert.match(emptyScriptRead, /还没有口播稿/)
  assert.match(emptyScriptRead, /当前还没有填写主题。/)
  assert.match(emptyScriptRead, /添加分镜/)

  const storyboard = plain(render(videoWorkspace.VideoStoryboard, {
    product: '春茶礼盒',
    segments: videoSegments,
    active: 1,
    rewriteAvailable: true,
    running: false,
    onSelect: noop,
    onUpdate: noop,
    onAdd: noop,
    onCopy: noop,
    onAlternate: noop,
    onRemove: noop,
  }))
  assert.ok(storyboard.indexOf('第一镜') < storyboard.indexOf('第二镜'), 'storyboard keeps segment order')
  for (const label of ['序号', '分镜', '口播', '画面', '操作']) assert.ok(storyboard.includes(label), `storyboard missing ${label}`)
  assert.match(storyboard, /<span class="slr-storyboard__no">01<\/span>/)
  assert.match(storyboard, /<span class="slr-storyboard__no">02<\/span>/)
  assert.match(storyboard, /点选一行可在「口播稿」里预览该段/)

  const timelineSegments = Array.from({ length: 12 }, (_, index) => ({
    id: `ch-${index + 1}`, name: `章节-${String(index + 1).padStart(2, '0')}`, purpose: '', spoken: `口播-${index + 1}`, action: '',
  }))
  const timeline = plain(render(liveWorkspace.LiveTimelinePanel, {
    product: '护手霜',
    segments: timelineSegments,
    active: 6,
    timelinePage: 1,
    timelinePageCount: 3,
    timelineItems: timelineSegments.slice(5, 10),
    onAdd: noop,
    onSelect: noop,
    onPageChange: noop,
  }))
  assert.match(timeline, /第 06 章/)
  assert.ok(timeline.includes('章节-06'))
  assert.equal(timeline.includes('章节-01'), false)
  assert.match(timeline, /2 \/ 3/)
  assert.equal((timeline.match(/class="wb-pressable slr-tl__block"/g) || []).length, 5)
  const timelineEmpty = plain(render(liveWorkspace.LiveTimelinePanel, {
    product: '护手霜', segments: [], active: 0, timelinePage: 0, timelinePageCount: 1, timelineItems: [], onAdd: noop, onSelect: noop, onPageChange: noop,
  }))
  assert.match(timelineEmpty, /暂无环节/)
  assert.match(timelineEmpty, /本场主题：护手霜。/)
  assert.match(timelineEmpty, /添加环节/)
  assert.equal(timelineEmpty.includes('slr-side-pager'), false)

  const prompter = plain(render(liveWorkspace.LivePrompterPanel, {
    segments: liveSegments,
    active: 1,
    playing: true,
    editedIds: new Set(['l2']),
    rewriteAvailable: true,
    running: false,
    onPrevChapter: noop,
    onNextChapter: noop,
    onTogglePlay: noop,
    onOpenPrompter: noop,
    onCopy: noop,
    onRemove: noop,
    onUpdate: noop,
    onAlternate: noop,
    onAdd: noop,
  }))
  assert.match(prompter, /第 2 章 · 当前稿/)
  assert.match(prompter, />介绍<\/div>/)
  assert.match(prompter, />口播二<\/div>/)
  assert.match(prompter, /本章目的：<b>讲卖点<\/b>/)
  assert.match(prompter, /已手工修改/)
  assert.match(prompter, /aria-pressed="true"/)
  assert.match(prompter, /暂停预演/)
  assert.match(prompter, /删除第 2 章/)
  const prompterLocked = plain(render(liveWorkspace.LivePrompterPanel, {
    segments: liveSegments, active: 2, playing: false, editedIds: new Set(), rewriteAvailable: false, running: false,
    onPrevChapter: noop, onNextChapter: noop, onTogglePlay: noop, onOpenPrompter: noop, onCopy: noop, onRemove: noop, onUpdate: noop, onAlternate: noop, onAdd: noop,
  }))
  assert.match(prompterLocked, /换一版需 AI 执行就绪/)
  assert.match(prompterLocked, /title="AI 执行未就绪，暂不能换一版"/)
  assert.match(prompterLocked, /预演流程/)
  assert.equal(prompterLocked.includes('已手工修改'), false)
  const prompterEmpty = plain(render(liveWorkspace.LivePrompterPanel, {
    segments: [], active: 0, playing: false, editedIds: new Set(), rewriteAvailable: false, running: false,
    onPrevChapter: noop, onNextChapter: noop, onTogglePlay: noop, onOpenPrompter: noop, onCopy: noop, onRemove: noop, onUpdate: noop, onAlternate: noop, onAdd: noop,
  }))
  assert.match(prompterEmpty, /还没有直播章节/)
  assert.match(prompterEmpty, /添加环节/)

  const checklist = model.buildLiveChecklist(liveSegments)
  const checklistHtml = plain(render(liveWorkspace.LiveChecklistPanel, {
    checklist,
    done: 1,
    page: 0,
    pageCount: 2,
    items: checklist.slice(0, 2),
    checked: { [checklist[0].key]: true },
    onCheckedChange: noop,
    onPageChange: noop,
  }))
  assert.match(checklistHtml, /控场清单（1\/\d+）/)
  assert.match(checklistHtml, /开播前/)
  assert.match(checklistHtml, /checked=""/)
  assert.match(checklistHtml, /1 \/ 2/)
  const checklistSinglePage = render(liveWorkspace.LiveChecklistPanel, {
    checklist, done: 0, page: 0, pageCount: 1, items: checklist, checked: {}, onCheckedChange: noop, onPageChange: noop,
  })
  assert.equal(checklistSinglePage.includes('slr-side-pager'), false)
})

test('both exported pages still SSR through the extracted views without fabricating results', () => {
  const videoHtml = render(studio.RestoredVideoScriptStudio, {
    context: { spaceId: 'views-ssr' },
    initialSegments: videoSegments,
  })
  assert.match(videoHtml, /data-studio-page="video-script"/)
  assert.match(videoHtml, /data-redesign-page="video-script"/)
  assert.match(videoHtml, /这条视频想讲什么？/)
  assert.match(videoHtml, /以下脚本由官方会话返回并回填|以下内容由你在本页手动编辑/)
  assert.ok(videoHtml.indexOf('第一镜') < videoHtml.indexOf('第二镜'))
  assert.match(videoHtml, /分镜表/)
  assert.match(videoHtml, /全屏提词器/)
  assert.equal(/(已生成|生成成功)/.test(videoHtml), false)
  assert.equal(videoHtml.includes('slr-prompter'), false)

  const twelve = Array.from({ length: 12 }, (_, index) => ({
    id: `ch-${index + 1}`, name: `章节-${String(index + 1).padStart(2, '0')}`, purpose: '', spoken: `口播-${index + 1}`, action: '',
  }))
  const liveHtml = render(studio.RestoredLiveScriptStudio, {
    context: { spaceId: 'views-ssr' },
    initialSegments: twelve,
    initialProducts: [{ id: 'p1', name: '商品甲', note: '备注甲' }],
  })
  assert.match(liveHtml, /data-studio-page="live-script"/)
  assert.match(liveHtml, /直播脚本输入/)
  assert.ok(liveHtml.includes('章节-05'))
  assert.equal(liveHtml.includes('章节-06'), false)
  assert.match(liveHtml, /控场清单（0\/13）/)
  assert.equal((liveHtml.match(/1 \/ 3/g) || []).length, 2)
  assert.match(liveHtml, /商品甲/)
  assert.equal(liveHtml.includes('slr-prompter'), false)
})

/* ------------------------------------------------------------------ */
/* Controlled callbacks (pure functions, no DOM)                       */
/* ------------------------------------------------------------------ */

test('header tabs, pager and input form emit only controlled callbacks with exact patches', () => {
  const onViewChange = spy()
  const tabs = pageHeader.ScriptViewTabs({ view: 'work', onViewChange })
  click(buttonByText(tabs, '历史'))
  click(buttonByText(tabs, '创作'))
  assert.deepEqual(onViewChange.calls, [['history'], ['work']])

  const onPageChange = spy()
  const pager = sidePager.SidePanelPager({ page: 1, pageCount: 3, onPageChange })
  click(byAria(pager, '上一页'))
  click(byAria(pager, '下一页'))
  assert.deepEqual(onPageChange.calls, [[0], [2]])
  assert.equal(sidePager.SidePanelPager({ page: 0, pageCount: 1, onPageChange }), null)

  const onConfigChange = spy()
  const onGenerate = spy()
  const onCancel = spy()
  const onHandoff = spy()
  const onReset = spy()
  const onToggleAdvanced = spy()
  const onToggleBreakdown = spy()
  const onMaterialChange = spy()
  const onPurposeAutoChange = spy()
  const onBreakdown = spy()
  const props = {
    mode: 'video',
    config: videoConfig,
    onConfigChange,
    advancedOpen: false,
    onToggleAdvanced,
    breakdownOpen: false,
    onToggleBreakdown,
    executionReady: true,
    running: false,
    handoffAvailable: true,
    canHandoff: true,
    handoffSending: false,
    onGenerate,
    onCancel,
    onHandoff,
    onReset,
    material: '',
    onMaterialChange,
    purposeAuto: true,
    onPurposeAutoChange,
    onBreakdown,
  }
  const form = inputForm.ScriptInputForm(props)
  const lastPatch = () => onConfigChange.calls.at(-1)?.[0]

  // Folded purpose/structure/length controls (six-page rebuild).
  click(buttonByText(form, '深度稿'))
  assert.deepEqual(lastPatch(), { durationSec: 300 })
  click(buttonByText(form, '短稿'))
  assert.deepEqual(lastPatch(), { durationSec: 30 })
  click(buttonByText(form, '按素材决定'))
  assert.deepEqual(lastPatch(), { durationSec: 60 })
  click(buttonByText(form, '转化'))
  assert.deepEqual(onPurposeAutoChange.calls.at(-1), [false])
  assert.deepEqual(lastPatch(), { goal: '转化', structureId: 'conv-pain-solution' })
  click(buttonByText(form, '自动判断'))
  assert.deepEqual(onPurposeAutoChange.calls.at(-1), [true])
  click(buttonByText(form, '问题诊断型'))
  assert.deepEqual(onPurposeAutoChange.calls.at(-1), [false])
  assert.deepEqual(lastPatch(), { structureId: 'acq-problem-diagnosis' })
  click(buttonByText(form, '自定义'))
  assert.deepEqual(lastPatch(), { structureId: 'custom' })
  click(buttonByText(form, '结构拆解'))
  assert.equal(onToggleBreakdown.calls.length, 1)
  const materialBox = byAria(form, '这条视频想讲什么')
  materialBox.props.onChange({ target: { value: '观点与案例素材' } })
  assert.deepEqual(onMaterialChange.calls.at(-1), ['观点与案例素材'])
  click(buttonByText(form, '添加素材'))
  assert.deepEqual(onMaterialChange.calls.at(-1), ['观点：\n案例或经历：\n想讲给谁听：'])
  click(buttonByText(form, '套用示例'))
  assert.ok(onMaterialChange.calls.at(-1)[0].includes('我想讲给上班族听'))
  assert.deepEqual(lastPatch(), { product: '儿童保温杯' })
  click(buttonByText(form, '先讲清这条视频是讲给谁听的'))
  assert.ok(onMaterialChange.calls.at(-1)[0].includes('先讲清这条视频是讲给谁听的'))
  click(buttonByText(form, '重置'))
  assert.equal(onReset.calls.length, 1)
  const moreButton = buttonByTextPart(form, '更多设置（选填）')
  click(moreButton)
  assert.equal(onToggleAdvanced.calls.length, 1)

  const productInput = collect(form).find((el) => el.type === ui.Input && el.props.inputClassName === 'slr-box__input')
  assert.ok(productInput, 'product input exists')
  productInput.props.onChange({ target: { value: '春茶礼盒' } })
  assert.deepEqual(lastPatch(), { product: '春茶礼盒' })
  let prevented = false
  productInput.props.onKeyDown({ key: 'Enter', nativeEvent: { isComposing: false }, preventDefault: () => { prevented = true } })
  assert.equal(prevented, true)
  assert.equal(onGenerate.calls.length, 1)
  productInput.props.onKeyDown({ key: 'Enter', nativeEvent: { isComposing: true }, preventDefault: noop })
  assert.equal(onGenerate.calls.length, 1, 'IME composition Enter must not trigger execution')

  const rootForm = collect(form).find((el) => el.type === 'form')
  let formPrevented = false
  rootForm.props.onSubmit({ preventDefault: () => { formPrevented = true } })
  assert.equal(formPrevented, true)
  assert.equal(onGenerate.calls.length, 2)

  const handoff = collect(form).find((el) => el.props?.['data-script-handoff'] !== undefined)
  assert.ok(handoff, 'handoff button exists')
  click(handoff)
  assert.equal(onHandoff.calls.length, 1)

  const runningForm = inputForm.ScriptInputForm({ ...props, running: true, handoffSending: true, canHandoff: false })
  click(buttonByText(runningForm, '取消执行'))
  assert.equal(onCancel.calls.length, 1)
  const runningHandoff = collect(runningForm).find((el) => el.props?.['data-script-handoff'] !== undefined)
  assert.ok(runningHandoff.props.disabled)
  assert.equal(textOf(runningHandoff), '正在带入 AI 对话…')
  assert.equal(textOf(collect(runningForm).find((el) => el.props?.['data-script-primary'] !== undefined)), '正在生成视频脚本…')

  const customForm = inputForm.ScriptInputForm({
    ...props,
    breakdownOpen: true,
    config: { ...videoConfig, structureId: 'custom', customStructure: '开场 + 演示' },
  })
  const customInput = collect(customForm).find((el) => el.type === ui.Input && String(el.props.placeholder ?? '').startsWith('例如：痛点场景'))
  assert.ok(customInput, 'custom structure input exists')
  customInput.props.onChange({ target: { value: '开场 + 演示 + 收尾' } })
  assert.deepEqual(lastPatch(), { customStructure: '开场 + 演示 + 收尾' })
  click(buttonByText(customForm, '+生活场景'))
  assert.deepEqual(lastPatch(), { customStructure: '开场 + 演示 + 生活场景' })
  assert.match(plain(flattenText(customForm.props.children)), /自定义结构（2 段）/)

  const referenceForm = inputForm.ScriptInputForm({ ...props, referenceMode: true })
  const refTextarea = byAria(referenceForm, '参考口播全文')
  refTextarea.props.onChange({ target: { value: '参考稿全文' } })
  assert.deepEqual(lastPatch(), { refCompetitor: '参考稿全文' })
  const ownTextarea = byAria(referenceForm, '你自己的样稿')
  ownTextarea.props.onChange({ target: { value: '自己的样稿' } })
  assert.deepEqual(lastPatch(), { refGood: '自己的样稿' })
  click(buttonByText(referenceForm, '载入参考稿'))
  assert.ok(lastPatch().refCompetitor.startsWith('示例参考稿'), 'load-reference fills the local example only')
  click(buttonByText(referenceForm, '拆解参考稿'))
  assert.equal(onBreakdown.calls.length, 1)

  const liveTree = inputForm.ScriptInputForm({
    ...props,
    mode: 'live',
    config: liveConfig,
    liveProducts: [{ id: 'p1', name: '商品甲', note: '' }],
    onAddProduct: noop,
    onUpdateProduct: noop,
    onRemoveProduct: noop,
  })
  const productEditor = collect(liveTree).find((el) => Array.isArray(el.props?.products) && typeof el.props?.onAddProduct === 'function')
  assert.ok(productEditor, 'live product editor receives controlled props')
  assert.deepEqual(productEditor.props.products, [{ id: 'p1', name: '商品甲', note: '' }])
})

test('advanced fields and live product editor forward every controlled edit', () => {
  const onConfigChange = spy()
  const lastPatch = () => onConfigChange.calls.at(-1)?.[0]
  const videoTree = advancedFields.AdvancedFields({
    mode: 'video', config: videoConfig, onConfigChange, strength: '平衡', referenceMode: false,
  })
  byAria(videoTree, '产品一句话介绍').props.onChange({ target: { value: '产品介绍' } })
  assert.deepEqual(lastPatch(), { intro: '产品介绍' })
  byAria(videoTree, '目标人群').props.onChange({ target: { value: '目标人群' } })
  assert.deepEqual(lastPatch(), { audience: '目标人群' })
  byAria(videoTree, '核心卖点').props.onChange({ target: { value: '卖点' } })
  assert.deepEqual(lastPatch(), { sellingPoints: '卖点' })
  byAria(videoTree, '用户痛点').props.onChange({ target: { value: '痛点' } })
  assert.deepEqual(lastPatch(), { pain: '痛点' })
  byAria(videoTree, '转化强度').props.onChange({ target: { value: '80' } })
  assert.deepEqual(lastPatch(), { strength: 80 })
  byAria(videoTree, '必须出现').props.onChange({ target: { value: '必须' } })
  assert.deepEqual(lastPatch(), { mustWords: '必须' })
  byAria(videoTree, '避免出现').props.onChange({ target: { value: '避免' } })
  assert.deepEqual(lastPatch(), { bannedWords: '避免' })
  byAria(videoTree, '你自己表现好的脚本').props.onChange({ target: { value: '样稿' } })
  assert.deepEqual(lastPatch(), { refGood: '样稿' })
  byAria(videoTree, '对标账号脚本').props.onChange({ target: { value: '对标' } })
  assert.deepEqual(lastPatch(), { refCompetitor: '对标' })
  assert.equal(collect(videoTree).some((el) => el.props?.['aria-label'] === '互动节点数量'), false)
  assert.equal(collect(videoTree).some((el) => el.props?.['aria-label'] === '福利或优惠（只填真实的）'), false)

  const liveTree = advancedFields.AdvancedFields({
    mode: 'live', config: liveConfig, onConfigChange, strength: '平衡', referenceMode: false,
  })
  byAria(liveTree, '福利或优惠（只填真实的）').props.onChange({ target: { value: '买一送一' } })
  assert.deepEqual(lastPatch(), { offer: '买一送一' })
  byAria(liveTree, '互动节点数量').props.onChange({ target: { value: '4' } })
  assert.deepEqual(lastPatch(), { interactionNodes: 4 })

  const referenceVideoTree = advancedFields.AdvancedFields({
    mode: 'video', config: videoConfig, onConfigChange, strength: '平衡', referenceMode: true,
  })
  assert.equal(collect(referenceVideoTree).some((el) => el.props?.['aria-label'] === '你自己表现好的脚本'), false)
  assert.equal(collect(referenceVideoTree).some((el) => el.props?.['aria-label'] === '对标账号脚本'), false)
  const referenceLiveTree = advancedFields.AdvancedFields({
    mode: 'live', config: liveConfig, onConfigChange, strength: '平衡', referenceMode: true,
  })
  assert.ok(collect(referenceLiveTree).some((el) => el.props?.['aria-label'] === '你自己表现好的脚本'))

  const onAddProduct = spy()
  const onUpdateProduct = spy()
  const onRemoveProduct = spy()
  const productsTree = liveProducts.LiveProductsEditor({
    products: [{ id: 'p1', name: '商品甲', note: '备注甲' }, { id: 'p2', name: '商品乙', note: '' }],
    onAddProduct,
    onUpdateProduct,
    onRemoveProduct,
  })
  byAria(productsTree, '第 1 个商品名称').props.onChange({ target: { value: '新商品名' } })
  assert.deepEqual(onUpdateProduct.calls.at(-1), ['p1', { name: '新商品名' }])
  byAria(productsTree, '第 1 个商品备注').props.onChange({ target: { value: '新备注' } })
  assert.deepEqual(onUpdateProduct.calls.at(-1), ['p1', { note: '新备注' }])
  click(byAria(productsTree, '删除第 2 个商品'))
  assert.deepEqual(onRemoveProduct.calls, [['p2']])
  click(buttonByText(productsTree, '添加商品'))
  assert.equal(onAddProduct.calls.length, 1)
})

test('video result and workspace views forward selection, editing, copy, rewrite and removal', () => {
  const onSelectTab = spy()
  const onAdd = spy()
  const onOpenPrompter = spy()
  const onCopyAll = spy()
  const header = videoResult.VideoResultHeader({
    productLabel: '主题',
    config: videoConfig,
    resultOrigin: 'manual',
    segmentsCount: 2,
    outputTabs: [{ id: 'script', label: '口播稿' }, { id: 'storyboard', label: '分镜表' }, { id: 'breakdown', label: '参考稿拆解' }],
    activeOutputTab: 'script',
    resultHint: '提示',
    onSelectTab,
    onAddSegment: onAdd,
    onOpenPrompter,
    onCopyAll,
  })
  click(buttonByText(header, '分镜表'))
  click(buttonByText(header, '参考稿拆解'))
  assert.deepEqual(onSelectTab.calls, [['storyboard'], ['breakdown']])
  const headerButtons = buttons(header)
  click(headerButtons.find((el) => textOf(el) === '添加分镜'))
  click(headerButtons.find((el) => textOf(el) === '全屏提词器'))
  click(headerButtons.find((el) => textOf(el) === '复制全文'))
  assert.equal(onAdd.calls.length, 1)
  assert.equal(onOpenPrompter.calls.length, 1)
  assert.equal(onCopyAll.calls.length, 1)

  const liveHeaderButtons = {
    onAddSegment: spy(),
    onOpenPrompter: spy(),
    onCopyAll: spy(),
  }
  const liveHeader = liveResult.LiveResultHeader({
    productLabel: '直播主题',
    config: liveConfig,
    resultOrigin: 'manual',
    segmentsCount: 0,
    productsCount: 0,
    ...liveHeaderButtons,
  })
  const liveHeaderButtonsEls = buttons(liveHeader)
  const liveAdd = liveHeaderButtonsEls.find((el) => textOf(el) === '添加环节')
  const livePrompter = liveHeaderButtonsEls.find((el) => textOf(el) === '全屏提词器')
  const liveCopy = liveHeaderButtonsEls.find((el) => textOf(el) === '复制全文')
  assert.ok(livePrompter.props.disabled && liveCopy.props.disabled)
  click(liveAdd)
  click(livePrompter)
  click(liveCopy)
  assert.equal(liveHeaderButtons.onAddSegment.calls.length, 1)
  assert.equal(liveHeaderButtons.onOpenPrompter.calls.length, 1)
  assert.equal(liveHeaderButtons.onCopyAll.calls.length, 1)
  const liveManualHint = liveHeader.props.children
  assert.ok(flattenText(liveManualHint).includes('手动添加直播环节后即可编辑提词稿与控场清单'))

  const onSelectSegment = spy()
  const onTogglePlay = spy()
  const phone = videoWorkspace.VideoPhonePreview({
    segments: videoSegments, active: 0, playing: false, onSelectSegment, onTogglePlay,
  })
  const dots = buttons(phone).filter((el) => String(el.props['aria-label'] ?? '').startsWith('跳到第 '))
  click(dots[1])
  click(buttonByText(phone, '预演节奏'))
  assert.deepEqual(onSelectSegment.calls, [[1]])
  assert.equal(onTogglePlay.calls.length, 1)
  const singlePhone = videoWorkspace.VideoPhonePreview({
    segments: [videoSegments[0]], active: 0, playing: false, onSelectSegment, onTogglePlay,
  })
  assert.ok(buttonByText(singlePhone, '预演节奏').props.disabled)

  const onSelect = spy()
  const onUpdate = spy()
  const onAddSegment = spy()
  const onCopy = spy()
  const onAlternate = spy()
  const onRemove = spy()
  const readProps = {
    product: '主题',
    segments: videoSegments,
    active: 0,
    editedIds: new Set(['v1']),
    rewriteAvailable: true,
    running: false,
    onSelect,
    onUpdate,
    onAdd: onAddSegment,
    onCopy,
    onAlternate,
    onRemove,
  }
  const read = videoWorkspace.VideoScriptRead(readProps)
  const articles = collect(read).filter((el) => el.type === 'article')
  assert.equal(articles.length, 2)
  click(articles[1])
  assert.deepEqual(onSelect.calls, [[1]])
  const firstTools = collect(articles[0]).find((el) => el.props?.seg?.id === 'v1' && typeof el.props.onCopy === 'function')
  assert.ok(firstTools, 'first segment tools element exists')
  const firstArticleTools = firstTools.type(firstTools.props)
  const copyResult = click(buttonByText(firstArticleTools, '复制'))
  assert.equal(copyResult.stopped, true)
  assert.deepEqual(onCopy.calls.at(-1), ['第一句口播'])
  const altResult = click(buttonByText(firstArticleTools, '换一版'))
  assert.equal(altResult.stopped, true)
  assert.deepEqual(onAlternate.calls, [[videoSegments[0]]])
  click(buttonByText(firstArticleTools, '删除'))
  assert.deepEqual(onRemove.calls, [['v1']])
  byEditable(read, '第 1 段名称').props.onCommit('  新名称  ')
  assert.deepEqual(onUpdate.calls.at(-1), ['v1', { name: '新名称' }])
  byEditable(read, '第 1 段名称').props.onCommit('   ')
  assert.deepEqual(onUpdate.calls.at(-1), ['v1', { name: '未命名分镜' }])
  byEditable(read, '第 1 段口播，可直接编辑').props.onCommit('新口播')
  assert.deepEqual(onUpdate.calls.at(-1), ['v1', { spoken: '新口播' }])
  byEditable(read, '第 1 段画面提示').props.onCommit('新画面')
  assert.deepEqual(onUpdate.calls.at(-1), ['v1', { visual: '新画面' }])
  const emptyRead = videoWorkspace.VideoScriptRead({ ...readProps, segments: [], active: 0, editedIds: new Set() })
  click(buttonByText(emptyRead, '添加分镜'))
  assert.equal(onAddSegment.calls.length, 1)

  const storyboardCallbacks = { onSelect: spy(), onUpdate: spy(), onAdd: spy(), onCopy: spy(), onAlternate: spy(), onRemove: spy() }
  const storyboard = videoWorkspace.VideoStoryboard({
    product: '主题',
    segments: videoSegments,
    active: 1,
    rewriteAvailable: true,
    running: false,
    ...storyboardCallbacks,
  })
  const table = collect(storyboard).find((el) => el.props?.className === 'slr-storyboard__table')
  assert.ok(table, 'storyboard delegates to shared data table')
  assert.equal(table.props.rows, videoSegments)
  assert.equal(table.props.rowKey(videoSegments[0]), 'v1')
  assert.equal(table.props.selectedKey, 'v2')
  assert.deepEqual(table.props.columns.map((column) => column.key), ['no', 'name', 'spoken', 'visual'])
  assert.equal(flattenText(table.props.columns[0].render(videoSegments[1])), '02')
  const nameCell = table.props.columns[1].render(videoSegments[0])
  assert.equal(nameCell.props.value, '第一镜')
  assert.equal(nameCell.props.ariaLabel, '第一镜名称')
  nameCell.props.onCommit('新分镜名')
  assert.deepEqual(storyboardCallbacks.onUpdate.calls.at(-1), ['v1', { name: '新分镜名' }])
  nameCell.props.onCommit(' ')
  assert.deepEqual(storyboardCallbacks.onUpdate.calls.at(-1), ['v1', { name: '未命名分镜' }])
  const spokenCell = table.props.columns[2].render(videoSegments[0])
  assert.equal(spokenCell.props.ariaLabel, '第一镜口播，可直接编辑')
  spokenCell.props.onCommit('改口播')
  assert.deepEqual(storyboardCallbacks.onUpdate.calls.at(-1), ['v1', { spoken: '改口播' }])
  const visualCell = table.props.columns[3].render(videoSegments[0])
  assert.equal(visualCell.props.ariaLabel, '第一镜画面提示')
  visualCell.props.onCommit('改画面')
  assert.deepEqual(storyboardCallbacks.onUpdate.calls.at(-1), ['v1', { visual: '改画面' }])
  table.props.onRowClick(videoSegments[1])
  assert.deepEqual(storyboardCallbacks.onSelect.calls, [[1]])
  const actionsElement = table.props.actions(videoSegments[1])
  const actionsTree = actionsElement.type(actionsElement.props)
  click(buttonByText(actionsTree, '复制'))
  assert.deepEqual(storyboardCallbacks.onCopy.calls.at(-1), ['第二句口播'])
  click(buttonByText(actionsTree, '换一版'))
  assert.deepEqual(storyboardCallbacks.onAlternate.calls, [[videoSegments[1]]])
  click(buttonByText(actionsTree, '删除'))
  assert.deepEqual(storyboardCallbacks.onRemove.calls, [['v2']])
  click(buttonByText(storyboard, '添加分镜'))
  assert.equal(storyboardCallbacks.onAdd.calls.length, 1)
})

test('live workspace views forward selection, playback, edits, checklist ticks and paging', () => {
  const onSelect = spy()
  const onPageChange = spy()
  const timeline = liveWorkspace.LiveTimelinePanel({
    product: '护手霜',
    segments: liveSegments,
    active: 0,
    timelinePage: 0,
    timelinePageCount: 2,
    timelineItems: liveSegments.slice(0, 2),
    onAdd: noop,
    onSelect,
    onPageChange,
  })
  const blocks = buttons(timeline).filter((el) => String(el.props.className).includes('slr-tl__block'))
  assert.equal(blocks.length, 2)
  click(blocks[1])
  assert.deepEqual(onSelect.calls, [[1]])
  const pager = collect(timeline).find((el) => typeof el.props?.onPageChange === 'function' && 'pageCount' in el.props)
  assert.ok(pager, 'timeline builds a controlled pager')
  assert.equal(pager.props.page, 0)
  assert.equal(pager.props.pageCount, 2)
  pager.props.onPageChange(1)
  assert.deepEqual(onPageChange.calls, [[1]])
  const onAddTimeline = spy()
  const emptyTimeline = liveWorkspace.LiveTimelinePanel({
    product: '', segments: [], active: 0, timelinePage: 0, timelinePageCount: 1, timelineItems: [], onAdd: onAddTimeline, onSelect, onPageChange,
  })
  click(buttonByText(emptyTimeline, '添加环节'))
  assert.equal(onAddTimeline.calls.length, 1)

  const onPrevChapter = spy()
  const onNextChapter = spy()
  const onTogglePlay = spy()
  const onOpenPrompter = spy()
  const onCopy = spy()
  const onRemove = spy()
  const onUpdate = spy()
  const onAlternate = spy()
  const onAdd = spy()
  const prompterProps = {
    segments: liveSegments,
    active: 1,
    playing: false,
    editedIds: new Set(['l2']),
    rewriteAvailable: true,
    running: false,
    onPrevChapter,
    onNextChapter,
    onTogglePlay,
    onOpenPrompter,
    onCopy,
    onRemove,
    onUpdate,
    onAlternate,
    onAdd,
  }
  const prompter = liveWorkspace.LivePrompterPanel(prompterProps)
  click(buttonByText(prompter, '上一章'))
  click(buttonByText(prompter, '下一章'))
  click(buttonByText(prompter, '换一版'))
  click(buttonByText(prompter, '预演流程'))
  click(buttonByText(prompter, '全屏提词器'))
  click(buttonByText(prompter, '复制本章'))
  click(buttonByText(prompter, '删除'))
  assert.equal(onPrevChapter.calls.length, 1)
  assert.equal(onNextChapter.calls.length, 1)
  assert.deepEqual(onAlternate.calls, [[liveSegments[1]]])
  assert.equal(onTogglePlay.calls.length, 1)
  assert.equal(onOpenPrompter.calls.length, 1)
  assert.deepEqual(onCopy.calls, [['口播二']])
  assert.deepEqual(onRemove.calls, [['l2']])
  byEditable(prompter, '第 2 章名称').props.onCommit(' 改名 ')
  assert.deepEqual(onUpdate.calls.at(-1), ['l2', { name: '改名' }])
  byEditable(prompter, '第 2 章名称').props.onCommit('  ')
  assert.deepEqual(onUpdate.calls.at(-1), ['l2', { name: '未命名环节' }])
  byEditable(prompter, '第 2 章口播，可直接编辑').props.onCommit('改口播')
  assert.deepEqual(onUpdate.calls.at(-1), ['l2', { spoken: '改口播' }])
  byEditable(prompter, '第 2 章互动与动作').props.onCommit('改动作')
  assert.deepEqual(onUpdate.calls.at(-1), ['l2', { action: '改动作' }])
  assert.equal(buttonByText(prompter, '上一章').props.disabled, false)
  assert.equal(buttonByText(prompter, '下一章').props.disabled, false)
  const firstChapter = liveWorkspace.LivePrompterPanel({ ...prompterProps, active: 0 })
  assert.equal(buttonByText(firstChapter, '上一章').props.disabled, true)
  const lastChapter = liveWorkspace.LivePrompterPanel({ ...prompterProps, active: 2 })
  assert.equal(buttonByText(lastChapter, '下一章').props.disabled, true)
  const oneChapter = liveWorkspace.LivePrompterPanel({ ...prompterProps, segments: [liveSegments[0]], active: 0 })
  assert.equal(buttonByText(oneChapter, '预演流程').props.disabled, true)
  const locked = liveWorkspace.LivePrompterPanel({ ...prompterProps, rewriteAvailable: false, running: true })
  assert.equal(buttonByText(locked, '换一版').props.disabled, true)
  assert.equal(buttonByText(locked, '换一版').props.title, 'AI 执行未就绪，暂不能换一版')
  const emptyPrompter = liveWorkspace.LivePrompterPanel({ ...prompterProps, segments: [], active: 0 })
  click(buttonByText(emptyPrompter, '添加环节'))
  assert.equal(onAdd.calls.length, 1)

  const checklist = model.buildLiveChecklist(liveSegments)
  const onCheckedChange = spy()
  const checklistPageChange = spy()
  const checklistPanel = liveWorkspace.LiveChecklistPanel({
    checklist,
    done: 1,
    page: 0,
    pageCount: 2,
    items: checklist.slice(0, 2),
    checked: { [checklist[0].key]: true },
    onCheckedChange,
    onPageChange: checklistPageChange,
  })
  const checkboxes = collect(checklistPanel).filter((el) => el.type === ui.Checkbox)
  assert.equal(checkboxes.length, 2)
  assert.equal(checkboxes[0].props.checked, true)
  assert.equal(checkboxes[1].props.checked, false)
  checkboxes[1].props.onChange(true)
  assert.deepEqual(onCheckedChange.calls, [[checklist[1].key, true]])
  const checklistPager = collect(checklistPanel).find((el) => typeof el.props?.onPageChange === 'function' && 'pageCount' in el.props)
  assert.ok(checklistPager)
  checklistPager.props.onPageChange(1)
  assert.deepEqual(checklistPageChange.calls, [[1]])
})

/* ------------------------------------------------------------------ */
/* Browser behavior through the exported pages                         */
/* ------------------------------------------------------------------ */

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import { RestoredLiveScriptStudio, RestoredVideoScriptStudio } from './plugins/workbench-brand/src/client/studios/restored/script-lab.tsx'

let root = null
const calls = { notify: [], handoff: [] }
window.__calls = calls
const actions = {
  notify: (message, tone) => calls.notify.push({ message, tone }),
  bringToConversation: () => {},
  onBack: () => {},
}
const videoSegments = [
  { id: 'v1', name: '第一镜', purpose: '开场', spoken: '第一句口播', visual: '画面一' },
  { id: 'v2', name: '第二镜', purpose: '转折', spoken: '第二句口播', visual: '画面二' },
  { id: 'v3', name: '第三镜', purpose: '', spoken: '第三句口播', visual: '' },
]
const liveSegments = Array.from({ length: 12 }, (_, index) => ({
  id: 'ch-' + (index + 1),
  name: '章节-' + String(index + 1).padStart(2, '0'),
  purpose: '',
  spoken: '口播-' + (index + 1),
  action: index % 3 === 0 ? '动作-' + (index + 1) : '',
}))
const liveProducts = [
  { id: 'p1', name: '商品甲', note: '备注甲' },
  { id: 'p2', name: '商品乙', note: '' },
]
window.__mountVideo = () => {
  if (!root) root = createRoot(document.getElementById('root'))
  root.render(React.createElement(RestoredVideoScriptStudio, {
    context: { spaceId: 'script-lab-views-browser' },
    actions,
    initialSegments: videoSegments,
  }))
}
window.__mountLive = () => {
  if (!root) root = createRoot(document.getElementById('root'))
  root.render(React.createElement(RestoredLiveScriptStudio, {
    context: { spaceId: 'script-lab-views-browser' },
    actions,
    initialSegments: liveSegments,
    initialProducts: liveProducts,
  }))
}
window.__unmount = () => {
  if (root) {
    root.unmount()
    root = null
  }
}
`

let server = null
let baseUrl = ''
let browser = null
let setupError = null

before(async () => {
  try {
    if (!existsSync(CHROME_PATH)) {
      setupError = new Error(`Chrome not found at ${CHROME_PATH}`)
      return
    }
    const result = await build({
      stdin: {
        contents: HARNESS_ENTRY,
        resolveDir: repoRoot,
        loader: 'tsx',
        sourcefile: 'script-lab-views-harness.tsx',
      },
      bundle: true,
      write: false,
      format: 'iife',
      platform: 'browser',
      target: 'es2020',
      jsx: 'automatic',
      loader: { '.css': 'text' },
      plugins: [visualUiStub()],
      define: { 'process.env.NODE_ENV': '"production"' },
      logLevel: 'silent',
    })
    const bundleCode = result.outputFiles[0].text
    server = createServer((request, response) => {
      if (request.url === '/bundle.js') {
        response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' })
        response.end(bundleCode)
        return
      }
      if (request.url === '/') {
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
        response.end('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>script lab views</title></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>')
        return
      }
      response.writeHead(404)
      response.end('not found')
    })
    await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
    const address = server.address()
    baseUrl = `http://127.0.0.1:${address.port}`
    browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] })
  } catch (error) {
    setupError = error
  }
})

after(async () => {
  try {
    await browser?.close()
  } finally {
    if (server) await new Promise((resolveClose) => server.close(resolveClose))
  }
})

test('browser: extracted views keep video editing, storyboard order, reference mode and live pagination working', async (t) => {
  if (setupError) {
    t.skip(`browser setup unavailable: ${setupError.message}`)
    return
  }
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'no-preference' })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  try {
    await page.goto(baseUrl)
    await page.waitForFunction(() => typeof window.__mountVideo === 'function')
    await page.evaluate(() => window.__mountVideo())
    await page.waitForSelector('[data-studio-page="video-script"]')

    // Controlled input form interactions update the page state.
    await page.locator('textarea[aria-label="这条视频想讲什么"]').fill('春茶礼盒的观点与案例')
    assert.equal(await page.locator('textarea[aria-label="这条视频想讲什么"]').inputValue(), '春茶礼盒的观点与案例')
    await page.locator('.slr-box__input').fill('春茶礼盒')
    await page.locator('.slr-basic__row[aria-label="创作目的"] button').filter({ hasText: /^转化$/ }).click()
    await page.waitForFunction(() => document.querySelector('.slr-sum')?.textContent?.includes('转化'))
    assert.match(await page.locator('.slr-sum').innerText(), /将按\s*转化、痛点解决型（PAS）、按素材决定\s*生成/)
    assert.match(await page.locator('.slr-sum').innerText(), /目标字数约\s*250\s*字/)
    await page.locator('.slr-basic__row[aria-label="成稿篇幅"] button').filter({ hasText: /^深度稿$/ }).click()
    await page.waitForFunction(() => document.querySelector('.slr-sum')?.textContent?.includes('1250'))
    assert.match(await page.locator('.slr-sum').innerText(), /目标字数约\s*1250\s*字/)
    assert.match(await page.locator('.slr-basic__row[aria-label="叙事结构"] button[aria-pressed="true"]').innerText(), /痛点解决型/)

    await page.locator('.slr-basic__row[aria-label="叙事结构"] button').filter({ hasText: /^自定义$/ }).click()
    await page.waitForSelector('.slr-customStruct')
    await page.locator('.slr-quick button').filter({ hasText: '+生活场景' }).click()
    assert.equal(await page.locator('.slr-customStruct input').inputValue(), '生活场景')
    await page.locator('.slr-basic__row[aria-label="叙事结构"] button.slr-link').click()
    await page.waitForSelector('.slr-inputCard .slr-breakdown')
    const breakdownText = await page.locator('.slr-inputCard .slr-breakdown').innerText()
    assert.match(breakdownText, /自定义结构（1 段）/)
    assert.match(breakdownText, /生活场景/)
    await page.locator('.slr-basic__row[aria-label="叙事结构"] button.slr-link').click()

    await page.locator('.slr-chip--adv').click()
    await page.waitForSelector('[aria-label="产品一句话介绍"]')
    await page.locator('[aria-label="产品一句话介绍"]').fill('一句话介绍')
    assert.equal(await page.locator('[aria-label="产品一句话介绍"]').inputValue(), '一句话介绍')
    await page.locator('.slr-chip--adv').click()

    // Output tabs and storyboard selection keep segment order and preview sync.
    await page.locator('.slr-output__head .slr-tabs button').filter({ hasText: /^分镜表$/ }).click()
    await page.waitForSelector('.slr-storyboard__table tbody tr')
    const rows = page.locator('.slr-storyboard__table tbody tr')
    assert.equal(await rows.count(), 3)
    const rowNames = await page.locator('.slr-storyboard__table tbody tr td:nth-child(2)').evaluateAll(
      (cells) => cells.map((cell) => cell.textContent.trim()),
    )
    assert.deepEqual(rowNames, ['第一镜', '第二镜', '第三镜'])
    await rows.nth(1).locator('td').first().click()
    await page.waitForFunction(() => document.querySelectorAll('.slr-storyboard__table tbody tr')[1]?.getAttribute('data-selected') === '')
    await page.locator('.slr-output__head .slr-tabs button').filter({ hasText: /^口播稿$/ }).click()
    await page.waitForSelector('.slr-script-block.is-active')
    assert.match(await page.locator('.slr-script-block.is-active').innerText(), /第二镜/)
    assert.match(await page.locator('.slr-phone__seg-tag').innerText(), /02 · 第二镜/)

    // Adding a segment selects it and updates the phone preview.
    await page.locator('.slr-output__actions button').filter({ hasText: '添加分镜' }).click()
    await page.waitForFunction(() => document.querySelectorAll('.slr-script-block').length === 4)
    await page.waitForFunction(() => document.querySelector('.slr-phone__seg-tag')?.textContent?.includes('04 · 新分镜 4'))
    assert.match(await page.locator('.slr-script-block.is-active').innerText(), /新分镜 4/)

    // Preview play toggles through the controlled view callback and page hook.
    const playButton = page.locator('.slr-phone__play button')
    await playButton.click()
    await page.waitForFunction(() => document.querySelector('.slr-phone__play button')?.textContent?.includes('暂停预演'))
    assert.equal(await playButton.getAttribute('aria-pressed'), 'true')
    await playButton.click()
    await page.waitForFunction(() => document.querySelector('.slr-phone__play button')?.textContent?.includes('预演节奏'))
    assert.equal(await playButton.getAttribute('aria-pressed'), 'false')

    // Reference mode swaps the controlled breakdown view and reference fields.
    await page.locator('.slr-modes button').filter({ hasText: '爆款复刻' }).click()
    await page.waitForSelector('.slr-breakdown-view')
    assert.match(await page.locator('.slr-breakdown-view').innerText(), /参考稿拆解/)
    assert.match(await page.locator('.slr-breakdown-view').innerText(), /参考稿逐段拆解/)
    assert.match(await page.locator('.slr-breakdown-view').innerText(), /素材对照/)
    assert.equal(await page.locator('button').filter({ hasText: /^拆解参考稿$/ }).count(), 1)
    await page.locator('textarea[aria-label="参考口播全文"]').fill('参考稿正文')
    assert.equal(await page.locator('textarea[aria-label="参考口播全文"]').inputValue(), '参考稿正文')
    await page.locator('.slr-modes button').filter({ hasText: '原创口播' }).click()
    await page.waitForSelector('.slr-breakdown-view', { state: 'detached' })
    assert.equal(await page.locator('.slr-script-block').count(), 4)

    // Live page: re-mount after unmount, verify timeline/chapter/pager and checklist paging.
    await page.evaluate(() => {
      window.__unmount()
      window.__mountLive()
    })
    await page.waitForSelector('[data-studio-page="live-script"]')
    assert.equal((await page.locator('.slr-tl__pager .slr-side-pager__meta').innerText()).trim(), '1 / 3')
    await page.locator('.slr-tl__pager button[aria-label="下一页"]').click()
    await page.waitForFunction(() => document.querySelector('.slr-tl__block b')?.textContent === '章节-06')
    assert.equal((await page.locator('.slr-tl__pager .slr-side-pager__meta').innerText()).trim(), '2 / 3')
    await page.locator('.slr-tl__block').first().click()
    await page.waitForFunction(() => document.querySelector('.slr-pm__head')?.textContent?.includes('第 6 章'))
    assert.equal((await page.locator('.slr-pm__body').innerText()).trim(), '口播-6')

    assert.equal((await page.locator('.slr-ck h5').innerText()).trim(), '控场清单（0/13）')
    const checklistLabels = await page.locator('.slr-ck__list label small').allTextContents()
    assert.deepEqual(checklistLabels.slice(0, 3), ['开播前', '第 1 章 · 章节-01', '第 2 章 · 章节-02'])
    await page.locator('.slr-ck__list input[type="checkbox"]').first().check()
    await page.waitForFunction(() => document.querySelector('.slr-ck h5')?.textContent?.includes('1/13'))
    await page.locator('.slr-ck__pager button[aria-label="下一页"]').click()
    await page.waitForFunction(() => document.querySelector('.slr-ck__list label small')?.textContent === '第 6 章 · 章节-06')
    assert.equal((await page.locator('.slr-ck__pager .slr-side-pager__meta').innerText()).trim(), '2 / 3')

    await page.evaluate(() => window.__unmount())
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
})
