import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { BRAIN_ROUTE_TABLE } from '../../../shared/brain-contract.ts'

const ROOT = process.cwd()
const BRAIN_DIR = 'src/features/brain'
const PAGE = `${BRAIN_DIR}/BrainPage.tsx`
const CSS = `${BRAIN_DIR}/brain.css`
const HELPERS = `${BRAIN_DIR}/brain-helpers.ts`
const DOMAIN_LAYOUT = 'src/features/domain/DomainLayout.tsx'

function read(relative: string): string {
  return readFileSync(join(ROOT, relative), 'utf8')
}

function brainFiles(): string[] {
  const dir = join(ROOT, BRAIN_DIR)
  const result: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isFile()) result.push(`${BRAIN_DIR}/${entry.name}`)
  }
  return result.sort()
}

function stripCssComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '')
}

test('入口文件齐全，BrainPage 默认导出并支持上下文 props', () => {
  for (const file of [PAGE, CSS, HELPERS]) {
    assert.equal(existsSync(join(ROOT, file)), true, `${file} 应存在`)
  }
  const page = read(PAGE)
  assert.match(page, /export default function BrainPage\b/)
  assert.match(page, /initialTab\?: 'memory' \| 'connections'/)
  assert.match(page, /context\?: 'memory' \| 'knowledge' \| 'projects'/)
  assert.match(page, /className="brain-shell"/)
  assert.ok(page.includes('本页是真库：MyBrain'))
  assert.ok(page.includes('我的记忆'))
  assert.ok(page.includes('知识库 · 真实资料'))
  assert.ok(page.includes('我的项目 · 真实资料'))
  assert.ok(page.includes('手工确认才写正式版本，自动学习未接入'))
})

test('单一客户端：只通过 useLocalAssistant().store.getClient()，不新建客户端或读取令牌', () => {
  const page = read(PAGE)
  assert.match(page, /useLocalAssistant\(\)/)
  assert.match(page, /store\.getClient\(\)/)
  assert.equal((page.match(/getClient\(/g) ?? []).length, 1)
  assert.equal(page.includes('new LocalWorkbenchClient'), false)
  assert.equal(page.includes('/local/v1'), false)
  for (const file of brainFiles()) {
    const source = read(file)
    assert.equal(/\bAuthorization\b|\bBearer\b/.test(source), false, `${file} 不应处理授权头或令牌`)
  }
})

test('不出现直接网络、存储、注入或阻塞式弹窗调用', () => {
  const forbidden: { label: string; pattern: RegExp }[] = [
    { label: 'fetch', pattern: /\bfetch\s*\(/ },
    { label: 'fetch 引用', pattern: /globalThis\.fetch|window\.fetch/ },
    { label: 'XMLHttpRequest', pattern: /\bXMLHttpRequest\b/ },
    { label: 'WebSocket', pattern: /\bWebSocket\b/ },
    { label: 'EventSource', pattern: /\bEventSource\b/ },
    { label: 'localStorage', pattern: /\blocalStorage\b/ },
    { label: 'sessionStorage', pattern: /\bsessionStorage\b/ },
    { label: 'indexedDB', pattern: /\bindexedDB\b/ },
    { label: 'document.cookie', pattern: /document\.cookie/ },
    { label: 'dangerouslySetInnerHTML', pattern: /dangerouslySetInnerHTML/ },
    { label: 'innerHTML', pattern: /\.innerHTML\b|\.outerHTML\b/ },
    { label: 'insertAdjacentHTML', pattern: /insertAdjacentHTML/ },
    { label: 'eval', pattern: /\beval\s*\(/ },
    { label: 'new Function', pattern: /new Function\b/ },
    { label: 'window.confirm', pattern: /window\.confirm\s*\(/ },
    { label: 'window.alert', pattern: /window\.alert\s*\(/ },
    { label: 'window.prompt', pattern: /window\.prompt\s*\(/ },
    { label: 'bare confirm', pattern: /(^|[^.\w])confirm\s*\(/ },
    { label: 'bare alert', pattern: /(^|[^.\w])alert\s*\(/ },
    { label: 'bare prompt', pattern: /(^|[^.\w])prompt\s*\(/ },
  ]
  for (const file of brainFiles()) {
    const source = read(file)
    for (const rule of forbidden) {
      assert.equal(rule.pattern.test(source), false, `${file} 命中禁止模式：${rule.label}`)
    }
  }
})

test('只调用合同路由表中的 POST 路由，且必需路由齐全', () => {
  const page = read(PAGE)
  const postPaths = new Map(BRAIN_ROUTE_TABLE.map((route) => [route.path, route.method]))
  const called = new Set<string>()
  const matches = page.matchAll(/postDomain\(\s*'([^']+)'/g)
  for (const match of matches) called.add(match[1])
  // 所有 postDomain 调用（含换行参数写法）都应能提取到路径
  const totalCalls = (page.match(/\bpostDomain\(/g) ?? []).length
  assert.equal(called.size > 0, true)
  assert.equal(totalCalls, (page.match(/postDomain\(/g) ?? []).length)

  const required = [
    '/brain/snapshot',
    '/brain/search',
    '/brain/document/save',
    '/brain/archive',
    '/brain/restore',
    '/brain/history',
    '/brain/delete-preview',
    '/brain/delete-confirm',
    '/brain/proposal/review',
    '/brain/entity',
    '/brain/template/save',
    '/brain/context-preview',
  ]
  for (const path of required) {
    assert.equal(called.has(path), true, `缺少路由调用 ${path}`)
  }
  for (const path of called) {
    assert.equal(postPaths.get(path), 'POST', `${path} 应在合同路由表中为 POST`)
  }
  // 未擅自接设置/活动写接口：仅只读展示 snapshot 中的偏好与活动
  assert.equal(called.has('/brain/settings'), false)
  assert.equal(called.has('/brain/activity'), false)
})

test('响应全部使用共享合同 schema，保存/审核/删除带必要并发字段', () => {
  const page = read(PAGE)
  const schemas = [
    'BrainSnapshotSchema',
    'BrainSearchResultSchema',
    'BrainSaveResultSchema',
    'BrainDocumentResultSchema',
    'BrainHistorySchema',
    'BrainDeletePreviewSchema',
    'BrainDeleteConfirmResultSchema',
    'BrainProposalReviewResultSchema',
    'BrainEntityResultSchema',
    'BrainTemplateSaveResultSchema',
    'BrainContextPreviewResultSchema',
  ]
  for (const schema of schemas) {
    assert.ok(page.includes(`${schema},`), `应导入 ${schema}`)
  }
  assert.match(page, /from '\.\.\/\.\.\/\.\.\/shared\/brain-contract\.ts'/)
  // 更新保存携带 id / expectedRevision / expectedHash；新建不传这三个字段由 helper 控制
  assert.ok(page.includes("editor.mode === 'create' ? { kind: 'create' } : { kind: 'edit', document: editor.document }"))
  assert.match(page, /'\/brain\/archive'[\s\S]{0,220}expectedRevision/)
  assert.match(page, /'\/brain\/restore'[\s\S]{0,220}expectedRevision/)
  assert.match(page, /'\/brain\/delete-preview'[\s\S]{0,220}expectedRevision/)
  assert.match(page, /'\/brain\/delete-confirm'[\s\S]{0,160}ticket: deletePreview\.ticket/)
  assert.match(page, /'\/brain\/proposal\/review'[\s\S]{0,220}BrainProposalReviewResultSchema/)
  assert.ok(page.includes('keep_both'))
  assert.ok(page.includes('overwrite'))
  assert.ok(page.includes('保留双方（另存新记忆）'))
  assert.ok(page.includes('覆盖当前目标'))
  assert.ok(page.includes('requestId: newRequestId()'))
  assert.ok(page.includes('id: entity.id'))
  assert.ok(page.includes('expectedRevision: entity.revision'))
})

test('复用 SystemConnections 与 openSettingsGuide，不复制连接面板', () => {
  const page = read(PAGE)
  assert.match(page, /import \{ SystemConnections \} from '\.\.\/system\/SystemConnections\.tsx'/)
  assert.match(page, /import \{ openSettingsGuide, useLocalAssistant \} from '\.\.\/ai-assistant\/index\.ts'/)
  assert.match(page, /<SystemConnections\s+client=\{client\}\s+onOpenAssistantSettings=\{openSettingsGuide\}\s*\/>/)
  assert.ok(page.includes("label: '插件与连接'"))
  assert.ok(page.includes("label: '记忆'"))
})

test('监听右栏更新事件并重新读取快照，同时清理监听', () => {
  const page = read(PAGE)
  assert.ok(page.includes("window.addEventListener('no996:brain-updated', handleBrainUpdated)"))
  assert.ok(page.includes("window.removeEventListener('no996:brain-updated', handleBrainUpdated)"))
  assert.match(page, /handleBrainUpdated = \(\) => \{\s*void load\(\)\s*\}/)
  // 事件监听只在组件客户端 effect 中使用 window，不在模块顶层直接访问
  const topLevel = page.slice(0, page.indexOf('export default function BrainPage'))
  assert.equal(/\bwindow\./.test(topLevel), false)
})

test('可访问性与纯文本渲染约定', () => {
  const page = read(PAGE)
  const layout = read(DOMAIN_LAYOUT)
  // 错误与加载状态复用 DomainLayout 的 role=alert / role=status
  assert.match(layout, /role=\{role \?\? \(tone === 'danger' \? 'alert' : 'status'\)\}/)
  assert.match(layout, /className="domain-loading" role="status"/)
  assert.ok((page.match(/<Alert tone="danger">/g) ?? []).length >= 6)
  assert.ok((page.match(/<DomainLoading\b/g) ?? []).length >= 4)
  // 正文与 diff 全部用 React 文本/pre 节点；无 HTML 字符串拼接
  assert.ok(page.includes('className="domain-prose brain-body"'))
  assert.ok(page.includes('className="brain-diff__value"'))
  assert.ok(page.includes('formatDiffValue(change.before)'))
  assert.ok(page.includes('formatDiffValue(change.after)'))
  assert.ok((page.match(/aria-label=/g) ?? []).length >= 25)
  assert.ok(page.includes('aria-pressed='))
  assert.ok(page.includes('role="group"'))
  assert.ok(page.includes('role="search"'))
  // 场景预览显著声明：不发送模型、不塞进聊天输入
  assert.ok(page.includes('不会自动发送给模型，也不会把正文拼进你的聊天输入'))
  // 空态入口
  assert.ok(page.includes('手写第一条记忆'))
  assert.ok(page.includes('创建项目 / 人设 / 产品'))
  // 历史恢复二次确认与永久删除两步
  assert.ok(page.includes('确认恢复为新版本'))
  assert.ok(page.includes('永久删除不可恢复（irreversible）'))
  assert.ok(page.includes('确认永久删除（不可恢复）'))
  assert.ok(page.includes('删除预览'))
})

test('只读引擎/设置区不提供假开关，活动只展示固定摘要', () => {
  const page = read(PAGE)
  assert.ok(page.includes('snapshot.engine.pluginConnected'))
  assert.ok(page.includes('snapshot.engine.autoCaptureActive'))
  assert.ok(page.includes('snapshot.engine.idleReviewActive'))
  assert.ok(page.includes('snapshot.engine.semanticSearch'))
  assert.ok(page.includes('snapshot.engine.indexState'))
  assert.ok(page.includes('偏好记录；自动执行未接入'))
  assert.ok(page.includes('不显示可操作的假开关'))
  assert.ok(page.includes('snapshot.settings.autoSuggest'))
  assert.ok(page.includes('snapshot.settings.autoCapture'))
  assert.ok(page.includes('snapshot.settings.idleReview'))
  assert.ok(page.includes('snapshot.activities.slice(0, 8)'))
  assert.ok(page.includes('activity.summary'))
  assert.equal(/snapshot\.settings\.(autoSuggest|autoCapture|idleReview)\s*=[^=]/.test(page), false)
})

test('brain.css 作用域全部带 .brain- 前缀，并含三栏与窄屏纵向堆叠', () => {
  const css = stripCssComments(read(CSS))
  const selectors: string[] = []
  for (const match of css.matchAll(/(^|[};])\s*([^{}@]+)\{/g)) {
    const group = match[2].trim()
    if (!group || group.startsWith('@')) continue
    for (const selector of group.split(',')) {
      const trimmed = selector.trim()
      if (trimmed) selectors.push(trimmed)
    }
  }
  assert.ok(selectors.length >= 40)
  for (const selector of selectors) {
    assert.ok(selector.includes('.brain-'), `选择器缺少 .brain- 作用域：${selector}`)
  }
  assert.ok(css.includes('grid-template-columns: minmax(190px, 218px) minmax(270px, 340px) minmax(0, 1fr)'))
  assert.ok(css.includes('@media (max-width: 1180px)'))
  assert.ok(css.includes('@media (max-width: 820px)'))
  assert.ok(css.includes('grid-template-columns: minmax(0, 1fr)'))
  assert.ok(css.includes('var(--brain-border)'))
  assert.ok(css.includes('var(--domain-border, var(--border'))
  assert.ok(css.includes('@media (max-width: 620px)'))
  // 不使用固定亮色背景或全局选择器
  assert.equal(/^\s*(html|body|:root|\*)\s*\{/m.test(css), false)
  assert.equal(css.includes('!important'), false)
})

test('helper 为纯函数模块，不依赖 React 或浏览器客户端', () => {
  const helpers = read(HELPERS)
  assert.equal(/from 'react'|from "react"|react-dom/.test(helpers), false)
  assert.equal(/services\/local-workbench|useLocalAssistant|postDomain/.test(helpers), false)
  assert.match(helpers, /^import type \{/m)
  for (const name of [
    'buildDocumentSaveRequest',
    'validateDocumentForm',
    'filterDocuments',
    'buildSearchRequest',
    'computeProposalChanges',
    'formatDiffValue',
    'buildProposalOverrides',
    'validateTemplateForm',
    'buildTemplateSaveRequest',
  ]) {
    assert.ok(helpers.includes(`export function ${name}`), `缺少 helper 导出 ${name}`)
  }
})
