import assert from 'node:assert/strict'
import test from 'node:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const scopes = ['src/services/local-workbench', 'src/features/ai-assistant']

function collect(dir) {
  const output = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) output.push(...collect(full))
    else if (/\.(ts|tsx|css)$/.test(entry.name)) output.push(full)
  }
  return output
}

const files = scopes.flatMap((scope) => collect(join(root, scope)))

function read(relPath) {
  return readFileSync(join(root, relPath), 'utf8')
}

test('源码清单：D05 生产文件全部位于两个允许目录内', () => {
  const rels = files.map((file) => relative(root, file).replaceAll('\\', '/')).sort()
  assert.ok(rels.includes('src/features/ai-assistant/index.ts'))
  assert.ok(rels.includes('src/features/ai-assistant/LocalAssistantProvider.tsx'))
  assert.ok(rels.includes('src/features/ai-assistant/LocalAssistantPanel.tsx'))
  assert.ok(rels.includes('src/features/ai-assistant/assistant-panel.css'))
  assert.ok(rels.includes('src/services/local-workbench/client.ts'))
  assert.ok(rels.includes('src/services/local-workbench/store.ts'))
  for (const rel of rels) {
    assert.ok(
      rel.startsWith('src/services/local-workbench/') || rel.startsWith('src/features/ai-assistant/'),
      rel,
    )
  }
})

test('源码扫描：无旧 Key/OpenAI 直连/旧 chat-client/危险 HTML 注入/浏览器持久化凭据/旧 Go 地址', () => {
  const forbidden = [
    { label: 'dangerouslySetInnerHTML', pattern: /dangerouslySetInnerHTML/ },
    { label: 'innerHTML', pattern: /\.innerHTML\b/ },
    { label: 'document.write', pattern: /document\.write\s*\(/ },
    { label: 'eval', pattern: /\beval\s*\(/ },
    { label: 'new Function', pattern: /new\s+Function\b/ },
    { label: '旧 api-settings', pattern: /api-settings/ },
    { label: '旧 chat-client', pattern: /chat-client/ },
    { label: '旧 AuthContext/useAuth', pattern: /\bAuthContext\b|\buseAuth\b/ },
    { label: 'OpenAI 兼容 URL', pattern: /chat\/completions|api\.openai\.com|responses\/v1|api\.anthropic\.com/i },
    { label: '模型 Key 字段', pattern: /\bapiKey\b|\bapi_key\b|\bsk-[A-Za-z0-9]{8,}/ },
    { label: '浏览器持久化凭据', pattern: /\blocalStorage\b|\bsessionStorage\b|document\.cookie|\bindexedDB\b/ },
    { label: '硬编码本机端口/旧服务地址', pattern: /\b8897\b|\b8898\b|\blocalhost\b|127\.0\.0\.1:\d+/ },
    { label: 'Node/服务端依赖', pattern: /process\.env|from ['"]node:|from ['"]ws['"]|@deepseek-ai\// },
    { label: '直接调用旧 auth/api 模块', pattern: /from ['"](?:@\/)?(?:auth|api)\// },
  ]
  const violations = []
  for (const file of files) {
    const rel = relative(root, file).replaceAll('\\', '/')
    const text = readFileSync(file, 'utf8')
    for (const rule of forbidden) {
      if (rule.pattern.test(text)) violations.push(`${rel}: ${rule.label}`)
    }
  }
  assert.deepEqual(violations, [])
})

test('网络入口收敛：只在 client.ts 访问 fetch/WebSocket，且只用相对 /local/v1 与同源派生地址', () => {
  const fetchUsers = []
  const socketUsers = []
  const openAiUsers = []
  for (const file of files) {
    const rel = relative(root, file).replaceAll('\\', '/')
    const text = readFileSync(file, 'utf8')
    if (/\bfetch\s*\(/.test(text)) fetchUsers.push(rel)
    if (/new\s+WebSocket\b|new\s+globalThis\.WebSocket\b/.test(text)) socketUsers.push(rel)
    if (/https?:\/\//.test(text)) openAiUsers.push(rel)
  }
  assert.deepEqual(fetchUsers, ['src/services/local-workbench/client.ts'])
  assert.deepEqual(socketUsers, ['src/services/local-workbench/client.ts'])
  // 生产代码不含任何绝对 http(s) URL（测试与文档链接除外）。
  assert.deepEqual(openAiUsers, [])
  const clientText = read('src/services/local-workbench/client.ts')
  assert.match(clientText, /'\/local\/v1'/)
  assert.match(clientText, /\/events/)
  assert.match(clientText, /BootstrapResponseSchema/)
  assert.match(clientText, /EventFrameSchema|createEventTicket/)
  // 所有共享契约都来自同源 shared 文件，而不是复制一套类型。
  assert.match(clientText, /shared\/workbench-contract\.ts/)
})

test('导出契约：Provider/View、命令式草稿/设置入口与壳层只读开关均存在', () => {
  const indexText = read('src/features/ai-assistant/index.ts')
  for (const name of [
    'LocalAssistantProvider',
    'LocalAssistantPanel',
    'useLocalAssistant',
    'useAssistantPanelOpen',
    'openAssistant',
    'openSettingsGuide',
    'selectAssistantView',
  ]) {
    assert.ok(indexText.includes(name), `index.ts 缺少导出 ${name}`)
  }
  const providerText = read('src/features/ai-assistant/LocalAssistantProvider.tsx')
  assert.match(providerText, /export function openAssistant\(options\?: \{ draft\?: string \}\)/);
  assert.match(providerText, /export function openSettingsGuide\(\)/)
  assert.match(providerText, /store\.getState\(\)\.panelOpen/)
  assert.match(providerText, /activeStore\.activate\(\)/)
  assert.match(providerText, /activeStore\.deactivate\(\)/)
  const panelText = read('src/features/ai-assistant/LocalAssistantPanel.tsx')
  // 输入法组合与 Enter 规则、Escape、焦点恢复、自动滚动、无障碍标注。
  assert.match(panelText, /onCompositionStart/)
  assert.match(panelText, /onCompositionEnd/)
  assert.match(panelText, /shouldSubmitOnEnter/)
  assert.match(panelText, /event\.isComposing/)
  assert.match(panelText, /'Escape'/)
  assert.match(panelText, /role="log"/)
  assert.match(panelText, /aria-live="polite"/)
  assert.match(panelText, /aria-busy=\{view\.isGenerating\}/)
  assert.match(panelText, /role="dialog"/)
  assert.match(panelText, /aria-label="输入消息"/)
  assert.match(panelText, /aria-label="打开 AI 对话"/)
  assert.match(panelText, /aria-label="关闭对话"/)
  assert.match(panelText, /aria-label="新对话"/)
  assert.match(panelText, /setSelectionRange/)
  assert.match(panelText, /scrollTop = element\.scrollHeight/)
  // 旧「清空对话」文案不再出现；新对话语义保留原生历史。
  assert.ok(!panelText.includes('清空对话'))
  assert.match(panelText, /新对话（只切换业务会话，不删除原生历史）/)
  // 正文按文本节点渲染，保留换行由 CSS white-space: pre-wrap 完成。
  assert.match(panelText, /\{item\.text\}/)
  // 设置弹层只读展示真实状态与官方入口命令，不渲染 Key 输入。
  assert.match(panelText, /npm run setup:subscription/)
  assert.ok(!/<Input\b/.test(panelText))
  assert.ok(!/type="password"/.test(panelText))
  // 样式只使用本仓令牌/局部类，无外链资源。
  const css = read('src/features/ai-assistant/assistant-panel.css')
  assert.match(css, /var\(--background/)
  assert.match(css, /var\(--foreground/)
  assert.match(css, /var\(--primary/)
  assert.ok(!/url\s*\(/.test(css), 'CSS 不应加载外链/图片资源')
  assert.ok(!/@import/.test(css))
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/)
  assert.match(css, /white-space: pre-wrap/)
})

test('“记住”允许在保存前删减、校对正文，原消息仅作来源，不直接当正文', () => {
  const panel = read('src/features/ai-assistant/LocalAssistantPanel.tsx')
  assert.ok(panel.includes('rememberBody'))
  assert.ok(panel.includes('要记住的正文'))
  assert.ok(panel.includes('window.getSelection()'))
  assert.ok(panel.includes('item.text.includes(selected)'))
  assert.ok(panel.includes('若你先在消息里划选了一段文字'))
  assert.ok(panel.includes('value={rememberBody}'))
  assert.ok(panel.includes('body,'))
  assert.ok(panel.includes('sourceText: target.text.slice(0, 20_000)'))
  assert.ok(panel.includes('记忆正文不能为空'))
  assert.ok(panel.includes('记忆正文不能超过 60000 个字符'))
  const css = read('src/features/ai-assistant/assistant-panel.css')
  assert.match(css, /\.la-memory-dialog__textarea\s*\{[^}]*min-height:\s*120px/)
})
