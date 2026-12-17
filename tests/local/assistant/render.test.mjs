import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, unlinkSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { build } from 'esbuild'
import { FakeSocket, FakeTimers, IDS, flushMicrotasks, frame, makeSnapshot, makeStatus } from './helpers.mjs'

const root = fileURLToPath(new URL('../../..', import.meta.url))

async function loadBundle() {
  const uiRoot = join(root, 'packages', 'ui', 'src')
  const entry = [
    "import { renderToStaticMarkup } from 'react-dom/server'",
    "import { LocalAssistantPanel, LocalAssistantProvider, LocalAssistantStore } from './src/features/ai-assistant/index.ts'",
    "import { LocalWorkbenchClient } from './src/services/local-workbench/client.ts'",
    'export { renderToStaticMarkup, LocalAssistantPanel, LocalAssistantProvider, LocalAssistantStore, LocalWorkbenchClient }',
  ].join('\n')
  const aliasPlugin = {
    name: 'no996-ui-alias',
    setup(buildApi) {
      buildApi.onResolve({ filter: /^@no996\/ui\/(.+)$/ }, (args) => {
        const name = args.path.slice('@no996/ui/'.length)
        for (const candidate of [join(uiRoot, `${name}.tsx`), join(uiRoot, `${name}.ts`), join(uiRoot, name)]) {
          if (existsSync(candidate)) return { path: candidate }
        }
        return null
      })
    },
  }
  const result = await build({
    stdin: { contents: entry, resolveDir: root, loader: 'tsx', sourcefile: 'render-entry.tsx' },
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    jsx: 'automatic',
    write: false,
    outfile: 'render-smoke.mjs',
    loader: { '.css': 'empty' },
    plugins: [aliasPlugin],
    external: [
      'react',
      'react-dom',
      'react-dom/server',
      'react/jsx-runtime',
      'lucide-react',
      '@base-ui/react',
      '@base-ui/react/*',
      'class-variance-authority',
      'clsx',
      'tailwind-merge',
      'zod',
    ],
    logLevel: 'silent',
  })
  const outfile = join(root, 'tests', 'local', 'assistant', `.render-smoke-${process.pid}.mjs`)
  writeFileSync(outfile, result.outputFiles[0].text, 'utf8')
  try {
    return { mod: await import(pathToFileURL(outfile).href), outfile }
  } catch (error) {
    try {
      unlinkSync(outfile)
    } catch {}
    throw error
  }
}

class RenderClient {
  constructor() {
    this.sockets = []
    this.status = makeStatus({ currentConversationId: IDS.c1 })
    this.snapshot = makeSnapshot(IDS.c1, {
      lastSeq: 2,
      latestRun: { conversationId: IDS.c1, runId: IDS.r1, requestId: IDS.q1, state: 'running' },
      messages: [
        { runId: IDS.r1, role: 'user', text: '记住青竹\n第二行' },
        { runId: IDS.r1, role: 'assistant', text: '<script>alert(1)</script>\n<img src=x onerror="bad()">' },
      ],
    })
  }
  async bootstrapFromLocation() {}
  async getStatus() {
    return this.status
  }
  async getSnapshot() {
    return this.snapshot
  }
  async createEventTicket() {
    return { ticket: 'ticket-render-abcdefghijklmnop', expiresAt: new Date().toISOString() }
  }
  getEventsUrl() {
    return 'ws://127.0.0.1:4000/local/v1/events'
  }
  openWebSocket(url) {
    const socket = new FakeSocket(url)
    this.sockets.push(socket)
    queueMicrotask(() => {
      if (!socket.closed.length) socket.open()
    })
    return socket
  }
}

test('React 服务端渲染冒烟：悬浮入口、抽屉空态/草稿/真实消息（转义 HTML）、停止、设置说明与错误隔离', async (t) => {
  const { mod, outfile } = await loadBundle()
  t.after(() => {
    try {
      unlinkSync(outfile)
    } catch {}
  })
  const { renderToStaticMarkup, LocalAssistantPanel, LocalAssistantProvider, LocalAssistantStore } = mod
  const client = new RenderClient()
  const store = new LocalAssistantStore(client, { timers: new FakeTimers(), createId: () => IDS.q2 })
  store.activate()
  await flushMicrotasks(16)
  const reactModule = await import('react')
  const React = reactModule.default ?? reactModule
  const html = () =>
    renderToStaticMarkup(React.createElement(LocalAssistantProvider, { store }, React.createElement(LocalAssistantPanel, null)))

  // 关闭态：仅唯一悬浮入口。
  let markup = html()
  assert.match(markup, /aria-label="打开 AI 对话"/)
  assert.match(markup, /AI 对话/)
  assert.ok(!markup.includes('la-assistant-drawer'))
  assert.ok(!markup.includes('la-assistant-settings-backdrop'))

  // 打开空态（先切到未绑定会话的新 store 观察空态与草稿）。
  const emptyClient = new RenderClient()
  emptyClient.status = makeStatus({ currentConversationId: null })
  emptyClient.snapshot = makeSnapshot(IDS.c1)
  const emptyStore = new LocalAssistantStore(emptyClient, { timers: new FakeTimers(), createId: () => IDS.q2 })
  emptyStore.activate()
  await flushMicrotasks(16)
  emptyStore.actions.openPanel()
  const emptyDraftMarkup = renderToStaticMarkup(
    React.createElement(LocalAssistantProvider, { store: emptyStore }, React.createElement(LocalAssistantPanel, null)),
  )
  const disabledSend = emptyDraftMarkup.match(/<button type="submit"[^>]*aria-label="发送"[^>]*>/)
  assert.ok(disabledSend, '空草稿时渲染发送按钮')
  assert.match(disabledSend[0], /disabled=""/, '空白草稿时发送按钮禁用')
  emptyStore.actions.setDraft('<img src=x onerror="alert(1)">\n第二行')
  markup = renderToStaticMarkup(
    React.createElement(LocalAssistantProvider, { store: emptyStore }, React.createElement(LocalAssistantPanel, null)),
  )
  assert.match(markup, /id="la-assistant-title"/)
  assert.match(markup, /在这里输入问题，AI 会在右侧回复你。/)
  assert.match(markup, /aria-label="新对话"/)
  assert.match(markup, /aria-label="关闭对话"/)
  assert.match(markup, /aria-label="输入消息"/)
  assert.match(markup, /role="log"/)
  assert.match(markup, /aria-live="polite"/)
  // 草稿按 textarea 值转义，不成为可执行 HTML。
  assert.ok(!markup.includes('<img src=x'), '草稿中的 HTML 必须被转义')
  assert.match(markup, /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/)
  assert.match(markup, /placeholder="输入消息，Enter 发送，Shift\+Enter 换行"/)
  assert.match(markup, /aria-label="发送"/)
  const enabledSend = markup.match(/<button type="submit"[^>]*aria-label="发送"[^>]*>/)
  assert.ok(enabledSend)
  assert.ok(!enabledSend[0].includes('disabled=""'), '有草稿且服务就绪时发送可用')
  emptyStore.actions.closePanel()
  emptyStore.actions.openPanel()
  assert.equal(emptyStore.getState().draft, '<img src=x onerror="alert(1)">\n第二行', '关闭再开保留草稿')
  emptyStore.deactivate()

  // 真实消息态：HTML 全部转义为文本；生成中展示停止与 aria-busy。
  store.actions.openPanel()
  markup = html()
  assert.match(markup, /记住青竹\n第二行/)
  assert.ok(!markup.includes('<script>alert(1)</script>'), '助手正文 HTML 必须转义，不能注入脚本')
  assert.match(markup, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
  assert.ok(!markup.includes('<img src=x'), '助手正文图片标签必须转义')
  assert.match(markup, /aria-busy="true"/)
  assert.match(markup, /aria-label="停止生成"/)
  assert.match(markup, /停止/)
  assert.match(markup, /回复生成中…/)

  // 失败事件：诊断在 alert 区域展示，不拼进助手正文气泡；残文标未完成。
  const socket = client.sockets[0]
  socket.message(JSON.stringify(frame('failed', 3, { conversationId: IDS.c1, runId: IDS.r1, requestId: IDS.q1, error: { code: 'RATE_LIMITED', message: '请求过于频繁，请稍后重试。', action: 'wait' } })))
  markup = html()
  assert.match(markup, /role="alert"[^>]*class="la-assistant-alert"|class="la-assistant-alert"[^>]*role="alert"/)
  assert.match(markup, /请求过于频繁，请稍后重试。/)
  assert.match(markup, /回复失败 · 未完成/)
  assert.match(markup, /class="la-assistant-badge">未完成<\/span>/)
  // 助手气泡正文仍只有原始文本，不包含错误诊断。
  const bubbleMatch = markup.match(/class="la-assistant-bubble la-assistant-bubble--assistant la-assistant-bubble--incomplete"[\s\S]*?<\/div>/)
  assert.ok(bubbleMatch)
  assert.ok(!bubbleMatch[0].includes('频繁'))

  // 设置说明：真实状态、官方命令、无 Key/密码输入框。
  store.actions.openSettings()
  markup = html()
  assert.match(markup, /对话设置与配置说明/)
  assert.match(markup, /aria-modal="true"/)
  assert.match(markup, /openai-codex/)
  assert.match(markup, /gpt-5\.3-codex/)
  assert.match(markup, /npm run setup:subscription/)
  assert.match(markup, /实时增量显示（live）/)
  assert.ok(!markup.includes('type="password"'))
  assert.ok(!/<input\b/.test(markup), '设置说明不应出现任何输入框（不接收 Key）')
  assert.match(markup, /刷新状态/)
  store.actions.closeSettings()

  // 连接断开类提示与重连按钮。
  socket.serverClose()
  await flushMicrotasks(6)
  markup = html()
  assert.match(markup, /实时连接中断，正在重连（第 1 次）/)
  assert.ok(!markup.includes('type="password"'))
  store.deactivate()
})
