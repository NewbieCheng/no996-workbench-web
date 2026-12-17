import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const FEATURE_DIR = 'src/features/panels'
const OWN_FILES = ['PanelsPage.tsx', 'api.ts', 'model.ts', 'panels.css']

function read(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), 'utf8')
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
}

function extractImports(source: string): string[] {
  const cleaned = source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => line.replace(/(^|[^:'"`])\/\/.*$/, '$1'))
    .join('\n')
  const fromImports = [...cleaned.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)].map((match) => match[1]!)
  const sideEffects = [...cleaned.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)].map((match) => match[1]!)
  return [...new Set([...fromImports, ...sideEffects])]
}

test('P1 面板 UI 文件存在，PanelsPage 默认导出并接收 onOpenAssistant / initialPageId', () => {
  for (const file of OWN_FILES) {
    assert.ok(read(`${FEATURE_DIR}/${file}`).length > 0, `${file} 不应为空`)
  }
  const page = read(`${FEATURE_DIR}/PanelsPage.tsx`)
  assert.match(page, /export default function PanelsPage\s*\(/)
  assert.match(page, /onOpenAssistant\?: \(draft\?: string\) => void/)
  assert.match(page, /initialPageId\?: PageId/)
  assert.match(page, /useLocalAssistant\(\)/)
  assert.match(page, /store\.getClient\(\)/)
  assert.match(page, /createPanelApi\(store\.getClient\(\)\)/)
  assert.match(page, /className="panels-page"/)
})

test('P2 不使用直接 fetch / 浏览器存储 / HTML 注入 / 假样例 / 旧演示引用', () => {
  const sources = OWN_FILES.filter((file) => /\.(ts|tsx)$/.test(file)).map((file) => ({
    file,
    text: stripComments(read(`${FEATURE_DIR}/${file}`)),
  }))
  const forbidden: [string, RegExp][] = [
    ['直接 fetch', /\bfetch\s*\(/],
    ['localStorage', /\blocalStorage\b/],
    ['sessionStorage', /\bsessionStorage\b/],
    ['IndexedDB', /\bindexedDB\b/],
    ['HTML 注入', /dangerouslySetInnerHTML|innerHTML|outerHTML|insertAdjacentHTML|document\.write|srcDoc/],
    ['eval / new Function', /\beval\s*\(|\bnew Function\b/],
    ['XMLHttpRequest', /XMLHttpRequest/],
    ['WebSocket', /\bWebSocket\b/],
    ['document.cookie', /document\.cookie/],
    ['样例/旧演示模块', /ui-reference|fixtures\.|SAMPLE_|demo\.ts|team-demo/],
    ['模型直连 SDK', /dsh-sdk-client|openai-codex|apiKey/],
  ]
  for (const { file, text } of sources) {
    for (const [label, pattern] of forbidden) {
      assert.equal(pattern.test(text), false, `${file} 不应包含 ${label}`)
    }
  }
})

test('P3 只依赖 react、zod、共享合同、DomainLayout、助手 Provider 与本地模块', () => {
  const allowedExternal = new Set(['react', 'zod'])
  const allowedLocal = new Set([
    './api.ts',
    './model.ts',
    './panels.css',
    '../domain/DomainLayout.tsx',
    '../ai-assistant/LocalAssistantProvider.tsx',
    '../../services/local-workbench/errors.ts',
    '../../../shared/panel-contract.ts',
    '../../../shared/brain-contract.ts',
  ])
  for (const file of OWN_FILES.filter((name) => /\.(ts|tsx)$/.test(name))) {
    const source = stripComments(read(`${FEATURE_DIR}/${file}`))
    for (const specifier of extractImports(source)) {
      if (allowedExternal.has(specifier) || allowedLocal.has(specifier)) continue
      assert.fail(`${file} 出现未允许的导入：${specifier}`)
    }
  }
})

test('P4 所有网络调用都经 api.ts 的 client.postDomain，响应 schema 使用共享合同', () => {
  const api = read(`${FEATURE_DIR}/api.ts`)
  const page = read(`${FEATURE_DIR}/PanelsPage.tsx`)
  assert.match(api, /client\.postDomain\(/)
  assert.equal(/\bpostDomain\s*\(/.test(stripComments(page)), false)
  const schemaChecks: [string, string, string][] = [
    ['snapshot', 'snapshot', 'PanelSnapshotSchema'],
    ['savePanel', 'save', 'PanelSpecSchema'],
    ['pinPanel', 'pin', 'PanelSpecSchema'],
    ['archivePanel', 'archive', 'PanelSpecSchema'],
    ['duplicatePanel', 'duplicate', 'PanelSpecSchema'],
    ['deletePanel', 'delete', 'PanelDeleteResultSchema'],
    ['proposalFromText', 'proposalFromText', 'PanelProposalSchema'],
    ['workCreate', 'workCreate', 'PanelWorkSchema'],
    ['workUpdate', 'workUpdate', 'PanelWorkSchema'],
    ['workHandoff', 'workHandoff', 'PanelWorkSchema'],
    ['workReceive', 'workReceive', 'WorkReceiveResultSchema'],
    ['workList', 'workList', 'PanelWorkListSchema'],
    ['workGet', 'workGet', 'PanelWorkSchema'],
    ['workArchive', 'workArchive', 'PanelWorkSchema'],
  ]
  for (const [method, pathKey, schema] of schemaChecks) {
    assert.ok(
      api.includes(`client.postDomain(PANEL_PATHS.${pathKey},`) &&
        api.includes(`, ${schema}, signal)`),
      `api.${method} 应通过 client.postDomain 使用 PANEL_PATHS.${pathKey} 与 ${schema}`,
    )
    assert.ok(api.includes(`    ${method}(`), `缺少 api.${method}`)
  }
  assert.ok(api.includes('PanelWorkListSchema = z.array(PanelWorkSchema)'))
  // 共享合同里的真实 server 路由是 proposal-from-text（不是 propose-from-text）
  assert.ok(api.includes('/proposal-from-text`'))
  for (const pathPart of [
    '/snapshot`',
    '/save`',
    '/pin`',
    '/archive`',
    '/duplicate`',
    '/delete`',
    '/work/create`',
    '/work/update`',
    '/work/handoff`',
    '/work/receive`',
    '/work/list`',
    '/work/get`',
    '/work/archive`',
  ]) {
    assert.ok(api.includes(pathPart), `缺少面板接口路径 ${pathPart}`)
  }
  assert.ok(api.includes('globalThis.crypto.randomUUID()'))
  // 不用 HTML 方式渲染任何内容：JSX 文本由 React 转义
  assert.equal(/<\/?[a-z]+[^>]*dangerouslySetInnerHTML/i.test(stripComments(page)), false)
  // 页面不能直接构造 /local/v1 网络地址
  assert.equal(stripComments(page).includes('/local/v1'), false)
})

test('P5 设计器用共享 PanelDraftSchema 校验并保留草稿，保存带 id/expectedRevision，错误有 role=alert', () => {
  const model = read(`${FEATURE_DIR}/model.ts`)
  const page = read(`${FEATURE_DIR}/PanelsPage.tsx`)
  assert.match(model, /PanelDraftSchema\.safeParse\(/)
  assert.match(page, /validateEditorDraft\(draft\)/)
  assert.match(page, /setShowEditorIssues\(true\)/)
  assert.match(page, /草稿未保存：请修正以下/)
  assert.match(page, /role="alert"/)
  assert.match(page, /草稿已保留/)
  assert.match(page, /expectedRevision: baseRevision/)
  assert.match(page, /id: basePanelId/)
  assert.match(page, /PanelDraft/)
  assert.match(page, /名称/)
  assert.match(page, /字段键/)
  assert.match(page, /前置步骤/)
  assert.match(page, /reviewGate/)
})

test('P6 使用/收稿/交接/回填承诺与实际行为一致', () => {
  const page = stripComments(read(`${FEATURE_DIR}/PanelsPage.tsx`))
  const model = stripComments(read(`${FEATURE_DIR}/model.ts`))
  // 新工作空表单：每次成功创建后清空
  assert.match(page, /setNewWorkInputs\(\{\}\)/)
  assert.match(page, /serializeInputs\(panel\.fields, newWorkInputs\)/)
  // 切换面板清空未保存输入并提示
  assert.match(page, /未保存的\$\{cleared\.join\('、'\)\}已清空/)
  // 收稿：声明槽位 + receive + 回执 + schema
  assert.match(page, /declaredOutputSlots\(selectedPanel\)/)
  assert.match(page, /api\.workReceive\(payload, signal\)/)
  assert.match(page, /收稿回执/)
  assert.match(page, /groupOutputsBySlot\(selectedWork\.outputs\)/)
  // 复制为回填稿：只在有剪贴板时复制文本，并明确提示到来源页面粘贴校对
  assert.match(page, /navigator\.clipboard/)
  assert.match(page, /复制为回填稿/)
  assert.match(page, /请到来源页面手动粘贴并校对/)
  assert.match(page, /本页不会自动修改原页面控件/)
  // 交接：先 POST work/handoff，成功后才打开右栏；回退 openAssistant；显示未发送
  const openIndex = page.indexOf('api.workHandoff(payload, signal)')
  const assistantIndex = page.indexOf('onOpenAssistant(savedText)')
  assert.ok(openIndex > 0 && assistantIndex > openIndex)
  assert.match(page, /else openAssistant\(\{ draft: savedText \}\)/)
  assert.match(page, /未发送/)
  // 从文字生成明确本地规则，未调用模型
  assert.match(page, /api\.proposalFromText\(payload, signal\)/)
  assert.match(page, /本地规则草案，未调用模型/)
  assert.match(page, /不会自动发送或改写原页面控件/)
  // 历史/归档恢复/固定/复制/删除有工作提示
  assert.match(page, /不能删除；请改用归档/)
  assert.match(page, /handleRestorePanel/)
  assert.match(page, /handleTogglePin/)
  assert.match(page, /handleDuplicatePanel/)
  assert.match(page, /snapshot\?\.activities/)
  // 所有调用带 AbortController / 代次忽略
  assert.match(page, /new AbortController\(\)/)
  assert.match(page, /controller\.signal\.aborted/)
  assert.match(page, /seqRef\.current\.get\(key\) !== seq/)
  assert.match(page, /retry/)
  // 纯函数模型不使用 React/DOM 网络存储
  assert.equal(/\buseState\b|\buseEffect\b|\bnavigator\b|\bdocument\b|\bwindow\b|\bglobalThis\b/.test(model), false)
})

test('P7 样式全部限定在 .panels-* 前缀，三栏宽屏网格 + 窄屏堆叠 + 深浅令牌', () => {
  const css = stripComments(read(`${FEATURE_DIR}/panels.css`))
  const withoutAtRules = css.replace(/@media[^{]*\{/g, '').replace(/@keyframes[^{]*\{/g, '')
  for (const selectorGroup of withoutAtRules.split('}')) {
    const selectorText = selectorGroup.split('{')[0]?.trim() ?? ''
    if (selectorText === '') continue
    for (const selector of selectorText.split(',')) {
      const trimmed = selector.trim()
      if (trimmed === '') continue
      assert.ok(trimmed.includes('.panels-'), `CSS 选择器未限定在 .panels-*：${trimmed.slice(0, 120)}`)
    }
  }
  assert.match(css, /grid-template-columns:\s*232px minmax\(0, 1fr\) 344px/)
  assert.match(css, /@media \(max-width: 1024px\)/)
  assert.match(css, /grid-template-columns:\s*minmax\(0, 1fr\)/)
  assert.match(css, /var\(--panels-fg\)/)
  assert.match(css, /var\(--panels-primary\)/)
  assert.match(css, /var\(--panels-muted-fg\)/)
  assert.match(css, /:focus-visible/)
  assert.match(read(`${FEATURE_DIR}/PanelsPage.tsx`), /import '\.\/panels\.css'/)
})

test('P8 我的面板输出可人工存为待确认记忆候选，且只经 api.ts 发起请求', () => {
  const api = read(`${FEATURE_DIR}/api.ts`)
  const page = stripComments(read(`${FEATURE_DIR}/PanelsPage.tsx`))
  assert.ok(api.includes("client.postDomain('/brain/proposal/create', input, BrainProposalCreateResultSchema, signal)"))
  assert.ok(api.includes('createMemoryProposal(input'))
  assert.equal(/\bpostDomain\s*\(/.test(page), false)
  assert.ok(page.includes('handleSaveOutputAsMemory'))
  assert.ok(page.includes("sourceKind: 'manual'"))
  assert.ok(page.includes('存为记忆候选'))
  assert.ok(page.includes('已存为记忆候选（待确认）'))
  assert.ok(page.includes("window.dispatchEvent(new Event('no996:brain-updated'))"))
  assert.ok(page.includes('不会自动改写规则，也不会调用模型'))
})
