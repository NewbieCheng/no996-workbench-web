import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PANEL_API_PREFIX } from '../../../shared/panel-contract.ts'
import { PAGE_BRIDGE_PATHS } from '../../../src/features/panels/page-bridge/helpers.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const BRIDGE_DIR = join(ROOT, 'src', 'features', 'panels', 'page-bridge')

function readBridge(name: string): string {
  return readFileSync(join(BRIDGE_DIR, name), 'utf8')
}

function listBridgeFiles(dir = BRIDGE_DIR): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...listBridgeFiles(full))
    else out.push(relative(BRIDGE_DIR, full).replace(/\\/g, '/'))
  }
  return out
}

/** Adds line breaks so a source line can be reported, keeping comments out of checks. */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => line.replace(/(^|[^:'"`])\/\/.*$/, '$1'))
    .join('\n')
}

function findAll(source: string, pattern: RegExp): string[] {
  const matches: string[] = []
  const regex = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`)
  let match: RegExpExecArray | null
  while ((match = regex.exec(source)) !== null) {
    matches.push(match[0])
    if (match[0].length === 0) regex.lastIndex += 1
  }
  return matches
}

test('page bridge directory has the expected component, helpers, index and stylesheet', () => {
  const files = listBridgeFiles().sort()
  assert.ok(files.includes('PageWorkbenchBridge.tsx'))
  assert.ok(files.includes('helpers.ts'))
  assert.ok(files.includes('page-bridge.css'))
  assert.ok(files.includes('index.ts'))
  for (const file of files) assert.equal(/\.test\.|\.md$|\.json$/.test(file), false, `unexpected file ${file}`)
})

test('bridge source uses no direct network, storage, token or unsafe DOM APIs', () => {
  const sourceFiles = listBridgeFiles().filter((file) => file.endsWith('.ts') || file.endsWith('.tsx'))
  const forbidden = [
    /\bfetch\s*\(/,
    /\blocalStorage\b/,
    /\bsessionStorage\b/,
    /\bdocument\.cookie\b/,
    /\bXMLHttpRequest\b/,
    /\bWebSocket\b/,
    /\bEventSource\b/,
    /\bAuthorization\b/,
    /\bBearer\b/,
    /\bdangerouslySetInnerHTML\b/,
    /\.innerHTML\b/,
    /\.outerHTML\b/,
    /\binsertAdjacentHTML\b/,
    /\beval\s*\(/,
    /\bnew\s+Function\b/,
    /\bMath\.random\s*\(/,
    /\bsetTimeout\s*\(/,
    /\bsetInterval\s*\(/,
    /\/local\/v1/,
  ]
  for (const file of sourceFiles) {
    const code = stripComments(readBridge(file))
    for (const pattern of forbidden) {
      assert.equal(pattern.test(code), false, `${file} matches forbidden ${pattern}`)
    }
    assert.equal(/tests\//.test(code), false, `${file} mentions a tests path`)
    assert.equal(/docs\//.test(code), false, `${file} mentions a docs path`)
    assert.equal(/UI\s*预览|虚构|假数据|mock|fixture/i.test(code), false, `${file} contains fake/sample wording`)
  }
})

test('output history can explicitly save a pending memory candidate without claiming direct commit', () => {
  const component = stripComments(readBridge('PageWorkbenchBridge.tsx'))
  assert.ok(component.includes("postDomain('/brain/proposal/create'"))
  assert.ok(component.includes('BrainProposalCreateRequestSchema'))
  assert.ok(component.includes('BrainProposalCreateResultSchema'))
  assert.ok(component.includes("sourceKind: 'manual'"))
  assert.ok(component.includes('setMemorySavedKeys'))
  assert.ok(component.includes("window.dispatchEvent(new Event('no996:brain-updated'))"))
  const text = readBridge('PageWorkbenchBridge.tsx')
  assert.ok(text.includes('存为记忆候选'))
  assert.ok(text.includes('已存为记忆候选（待确认）'))
  assert.ok(text.includes('才会写入正式记忆'))
  assert.ok(text.includes('不会自动改写规则，也不会调用模型'))
  assert.equal(/fetch\s*\(|XMLHttpRequest|WebSocket|localStorage/.test(component), false)
})

test('all network calls go through the store client postDomain with the six panel paths and schemas', () => {
  const component = stripComments(readBridge('PageWorkbenchBridge.tsx'))
  const calls = findAll(component, /postDomain\(\s*PAGE_BRIDGE_PATHS\.(\w+)/)
  assert.equal(calls.length, 6, `expected 6 postDomain calls, got ${calls.length}`)
  const keys = calls.map((call) => /PAGE_BRIDGE_PATHS\.(\w+)/.exec(call)![1]).sort()
  assert.deepEqual(keys, ['proposalFromText', 'save', 'snapshot', 'workCreate', 'workHandoff', 'workReceive'])

  // Every postDomain call also supplies a response schema and the AbortController signal.
  const callPattern = /postDomain\(\s*PAGE_BRIDGE_PATHS\.\w+\s*,\s*[\s\S]*?Schema\s*,\s*controller\.signal\s*,?\s*\)/g
  assert.equal(findAll(component, callPattern).length, 6)

  assert.ok(component.includes("useLocalAssistant()"))
  assert.ok(component.includes('store'))
  assert.ok(component.includes('.getClient()'))
  assert.equal(/getDomain\(|new LocalWorkbenchClient|createEventTicket/.test(component), false)

  // Paths passed to the client omit the `/local/v1` api base (the client adds it once).
  assert.equal(PANEL_API_PREFIX, '/local/v1/panels')
  for (const path of Object.values(PAGE_BRIDGE_PATHS)) {
    assert.ok(path.startsWith('/panels/'))
    assert.equal(path.startsWith('/local/v1'), false)
  }
})

test('helper paths match the actual shared contract prefix and server panel routes', () => {
  // The client adds its `/local/v1` apiBase to these `/panels/...` paths.
  const expectedPaths: Record<keyof typeof PAGE_BRIDGE_PATHS, string> = {
    snapshot: `${PANEL_API_PREFIX}/snapshot`,
    save: `${PANEL_API_PREFIX}/save`,
    proposalFromText: `${PANEL_API_PREFIX}/proposal-from-text`,
    workCreate: `${PANEL_API_PREFIX}/work/create`,
    workHandoff: `${PANEL_API_PREFIX}/work/handoff`,
    workReceive: `${PANEL_API_PREFIX}/work/receive`,
  }
  for (const key of Object.keys(expectedPaths) as (keyof typeof PAGE_BRIDGE_PATHS)[]) {
    assert.equal(`/local/v1${PAGE_BRIDGE_PATHS[key]}`, expectedPaths[key])
  }
  const serverRoutes = readFileSync(join(ROOT, 'server', 'panels', 'routes.ts'), 'utf8')
  for (const path of Object.values(PAGE_BRIDGE_PATHS)) {
    const suffix = path.replace('/panels/', '')
    assert.ok(serverRoutes.includes(`'${suffix}'`) || serverRoutes.includes(`\`${suffix}\``), `server route missing ${suffix}`)
  }
  const component = stripComments(readBridge('PageWorkbenchBridge.tsx'))
  assert.equal(component.includes('/panels/'), false, 'component must use PAGE_BRIDGE_PATHS, not raw paths')
  assert.equal(component.includes('propose-from-text'), false)
})

test('bridge is route-aware, dialog-based, aborts stale responses and keeps drafts on failure', () => {
  const raw = readBridge('PageWorkbenchBridge.tsx')
  const component = stripComments(raw)
  assert.ok(component.includes('useLocation()'))
  assert.ok(component.includes('resolveWorkbenchPageId(pathname)'))
  assert.ok(component.includes('PAGE_REGISTRY[pageId]'))
  assert.ok(component.includes('if (!pageId || !page) return null'))
  assert.ok(component.includes('DomainDialog'))
  assert.ok(component.includes('pageBridgeTitle(page)'))
  assert.ok(component.includes('DomainTabs'))
  assert.ok(component.includes('AbortController'))
  assert.ok(component.includes('controller.signal.aborted'))
  assert.ok(component.includes('loadSeqRef.current'))
  assert.ok(component.includes('epochRef.current'))

  // The dialog tabs are exactly 本页工作 and 收稿回填.
  assert.ok(component.includes("{ id: 'work', label: '本页工作' }"))
  assert.ok(component.includes("{ id: 'receive', label: '收稿回填' }"))

  // Handoff and receive flows use the expected shared helpers and schemas.
  for (const schema of [
    'PanelSnapshotSchema',
    'SavePanelRequestSchema',
    'PanelSpecSchema',
    'PanelProposalSchema',
    'PanelInputsSchema',
    'SourceSchema',
    'PanelWorkSchema',
    'WorkCreateRequestSchema',
    'WorkHandoffRequestSchema',
    'WorkReceiveRequestSchema',
    'WorkReceiveResultSchema',
    'createPagePanelProposal',
    'declaredOutputSlots',
  ]) {
    assert.ok(component.includes(schema), `component should use ${schema}`)
  }
  assert.ok(component.includes("PAGE_BRIDGE_PATHS.proposalFromText"))
  assert.ok(component.includes('pendingWorkRef'))
  assert.ok(component.includes('requestIdFor('))
  assert.ok(/openAssistant\(\{\s*draft:\s*pending\.handoffText\s*\}\)/.test(component))
  assert.ok(component.includes('onOpenAssistant'))
  assert.ok(component.includes('navigator.clipboard.writeText(output.text)'))
  assert.ok(component.includes('WorkReceiveResultSchema'))
  assert.ok(/setSnapshot\(/.test(component), 'snapshot should be updated locally and re-read')
  assert.ok(component.includes('await loadSnapshot()'))
  assert.ok(component.includes('writeFailureMessage'))
  assert.ok(component.includes('不要重复提交'))
  assert.ok(component.includes('当前草稿已保留'))
})

test('bridge exposes accessible controls, required user-facing notices and no auto-false-claims', () => {
  const component = stripComments(readBridge('PageWorkbenchBridge.tsx'))
  for (const phrase of [
    '本页面板',
    '本页工作',
    '收稿回填',
    '创建本页工作面板',
    '已保存的本页面板',
    '带入右侧助手',
    '已带入右栏草稿 · 尚未发送',
    '登记收稿',
    '复制为回填稿',
    '已复制为回填稿，请回到本页对应控件粘贴并校对；本桥未直接改原页状态',
    '不能自动回填本页',
    '尚未发送',
    '不调用模型',
    '不会自动发送',
  ]) {
    assert.ok(component.includes(phrase), `missing phrase: ${phrase}`)
  }
  assert.ok(findAll(component, /role="alert"/).length >= 4)
  assert.ok(findAll(component, /role="status"/).length >= 3)
  assert.ok(findAll(component, /aria-label=/).length >= 8)
  assert.ok(component.includes('aria-live="polite"'))
  assert.ok(component.includes('aria-haspopup="dialog"'))
  assert.ok(component.includes('aria-expanded={open}'))
  assert.ok(component.includes('aria-required={field.required || undefined}'))
  assert.ok(component.includes('role="tabpanel"'))
  assert.ok(component.includes('</button>'))
  // Text is rendered as React children, never injected as HTML.
  assert.equal(/dangerouslySetInnerHTML|innerHTML/.test(component), false)
  assert.ok(component.includes("placeholder=\"填写数字\"") || component.includes("'填写数字'"))
  assert.ok(component.includes("field.kind === 'checklist'"))
  assert.ok(component.includes("field.kind === 'select'"))
})

test('index.ts exports the named bridge, its props type and pure helpers', () => {
  const index = readBridge('index.ts')
  assert.ok(index.includes("export { PageWorkbenchBridge, default } from './PageWorkbenchBridge.tsx'"))
  assert.ok(index.includes("export type { PageWorkbenchBridgeProps } from './PageWorkbenchBridge.tsx'"))
  for (const helper of [
    'buildHandoffDraft',
    'buildSavePanelRequest',
    'collectPanelInputs',
    'filterPagePanels',
    'filterPageWorks',
    'declaredSlotsForWork',
    'normalizeReceiveSource',
    'resolveWorkbenchPageId',
  ]) {
    assert.ok(index.includes(helper), `index.ts should re-export ${helper}`)
  }
  const component = readBridge('PageWorkbenchBridge.tsx')
  assert.ok(/^export function PageWorkbenchBridge\(/m.test(component))
  assert.ok(component.includes('export interface PageWorkbenchBridgeProps'))
  assert.ok(component.includes("import { openAssistant, useLocalAssistant } from '@/features/ai-assistant'"))
  assert.ok(component.includes("from '@/features/domain/DomainLayout'"))
})

test('help cards contain only the page-bridge scoped styles, theme tokens and narrow-screen rules', () => {
  const css = readBridge('page-bridge.css')
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '')
  assert.equal(/@import|url\(/i.test(withoutComments), false)
  assert.equal(/!important/.test(withoutComments), false)

  const selectors: string[] = []
  for (const rawLine of withoutComments.split('\n')) {
    const line = rawLine.trim()
    if (!line.includes('{')) continue
    const prefix = line.slice(0, line.indexOf('{')).trim()
    if (prefix.startsWith('@')) continue
    for (const part of prefix.split(',')) {
      const selector = part.trim()
      if (!selector) continue
      selectors.push(selector)
    }
  }
  assert.ok(selectors.length >= 25)
  for (const selector of selectors) {
    if (selector === 'to' || selector === 'from' || /^\d+%$/.test(selector)) continue
    assert.ok(selector.startsWith('.page-bridge'), `unscoped selector: ${selector}`)
  }

  for (const token of [
    'var(--border,',
    'var(--card,',
    'var(--foreground,',
    'var(--muted-foreground,',
    'var(--primary,',
    'var(--nav-width, 0px)',
    '--domain-border:',
    '--domain-card:',
    '--domain-fg:',
    '--domain-muted-fg:',
    '--domain-primary:',
  ]) {
    assert.ok(css.includes(token), `css should use ${token}`)
  }
  assert.ok(css.includes('left: calc(var(--nav-width, 0px) + 16px)'))
  assert.ok(css.includes('bottom: 20px'))
  assert.ok(css.includes('@media (max-width: 900px)'))
  assert.ok(css.includes('@media (max-width: 720px)'))
  assert.ok(css.includes('@media (max-width: 420px)'))
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'))
  assert.ok(css.includes(':focus-visible'))
  assert.ok(css.includes('@keyframes page-bridge-spin'))
  assert.ok(css.includes('overflow-wrap: anywhere'))
})

test('helpers.ts stays framework-free and only imports the shared panel contract', () => {
  const helpers = stripComments(readBridge('helpers.ts'))
  assert.equal(/from ['"]react/.test(helpers), false)
  assert.equal(/\b(document|window|navigator)\./.test(helpers), false)
  assert.equal(helpers.includes('dangerouslySetInnerHTML'), false)
  const imports = findAll(helpers, /from '[^']+'/)
  assert.equal(imports.length, 1)
  assert.ok(imports[0]!.includes('shared/panel-contract.ts'))
  // Every write builder is exported (and re-exported through index.ts).
  for (const name of [
    'buildHandoffDraft',
    'buildHandoffRequest',
    'buildReceiveRequest',
    'buildSavePanelRequest',
    'buildWorkCreateRequest',
    'collectPanelInputs',
    'filterPagePanels',
    'filterPageWorks',
    'declaredSlotsForWork',
    'normalizeReceiveSource',
    'resolveWorkbenchPageId',
    'sortOutputsNewestFirst',
  ]) {
    assert.ok(new RegExp(`export function ${name}\\(`).test(helpers), `helpers should export ${name}`)
  }
})
