import assert from 'node:assert/strict'
import test from 'node:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const missionDir = join(root, 'src', 'features', 'mission')

function collect(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name)
    return entry.isDirectory() ? collect(full) : [full]
  })
}

const files = collect(missionDir)
const rels = files.map((file) => relative(root, file).replaceAll('\\', '/')).sort()
const source = Object.fromEntries(
  files.map((file) => [relative(missionDir, file).replaceAll('\\', '/'), readFileSync(file, 'utf8')]),
)
const allCode = Object.entries(source)
  .filter(([name]) => /\.(ts|tsx)$/.test(name))
  .map(([, content]) => content)
  .join('\n')
const css = source['mission.css'] ?? ''

test('源码清单：总控台文件齐全且只包含允许的源码目录', () => {
  for (const expected of [
    'src/features/mission/MissionControlPage.tsx',
    'src/features/mission/SpaceStage.tsx',
    'src/features/mission/space-scene.ts',
    'src/features/mission/useTeamSnapshot.ts',
    'src/features/mission/mission-model.ts',
    'src/features/mission/mission.css',
  ]) {
    assert.ok(rels.includes(expected), `缺少 ${expected}`)
  }
  for (const rel of rels) {
    assert.ok(rel.startsWith('src/features/mission/'), rel)
    assert.match(rel, /\.(ts|tsx|css)$/)
  }
})

test('静态扫描：无浏览器 fetch/存储/套接字、无危险 HTML 注入、无旧演示种子或固定成员名', () => {
  const forbidden = [
    { label: '浏览器 fetch', pattern: /\bfetch\s*\(/ },
    { label: 'XMLHttpRequest', pattern: /XMLHttpRequest/ },
    { label: 'WebSocket', pattern: /\bWebSocket\b/ },
    { label: 'EventSource', pattern: /EventSource/ },
    { label: 'localStorage', pattern: /localStorage/i },
    { label: 'sessionStorage', pattern: /sessionStorage/i },
    { label: 'indexedDB', pattern: /indexedDB/i },
    { label: 'document.cookie', pattern: /document\.cookie/ },
    { label: 'dangerouslySetInnerHTML', pattern: /dangerouslySetInnerHTML/ },
    { label: '.innerHTML', pattern: /\.innerHTML\b/ },
    { label: 'document.write', pattern: /document\.write\s*\(/ },
    { label: 'eval', pattern: /\beval\s*\(/ },
    { label: 'new Function', pattern: /new\s+Function\b/ },
    { label: '旧 api-settings', pattern: /api-settings/ },
    { label: '旧 chat-client', pattern: /chat-client/ },
    { label: '旧演示种子 BOARD_PEOPLE', pattern: /BOARD_PEOPLE/ },
    { label: '旧演示容器 TeamHome', pattern: /\bTeamHome\b/ },
    { label: '旧演示缓存 team-demo', pattern: /team-demo/ },
    { label: '旧 home 演示目录', pattern: /features\/home/ },
    { label: '固定样例人名', pattern: /乔木|林夏|阿言|小满|陆川|苏禾|方舟/ },
  ]
  for (const { label, pattern } of forbidden) {
    const hit = allCode.match(pattern)
    assert.equal(hit, null, `不得出现 ${label}：${hit?.[0]}`)
  }
  assert.equal(allCode.match(/\b(DEMO|SAMPLE|FAKE)_[A-Z_]+/), null, '不得定义演示/样例成员或任务常量')
})

test('单一客户端：只通过 store.getClient().postDomain 调 /team 路由并带严格 schema', () => {
  assert.match(allCode, /useLocalAssistant\(\)/)
  assert.match(allCode, /store\.getClient\(\)/)
  assert.match(allCode, /getClient\(\)\s*\.\s*postDomain|client\.postDomain/)
  assert.match(source['useTeamSnapshot.ts'], /postDomain\(\s*'\/team\/snapshot'/)
  assert.match(source['useTeamSnapshot.ts'], /TeamSnapshotSchema/)
  assert.match(source['MissionControlPage.tsx'], /postDomain\('\/team\/send',\s*body,\s*TeamSendResultSchema\)/)
  assert.match(source['MissionControlPage.tsx'], /postDomain\('\/team\/note',\s*body,\s*TeamNoteResultSchema\)/)
  assert.match(source['MissionControlPage.tsx'], /crypto\.randomUUID\(\)/)
  for (const [name, content] of Object.entries(source)) {
    assert.ok(!content.includes('/local/v1'), `${name} 不应硬编码 API 基路径`)
  }
})

test('会话与运行态：读取 state.conversations，运行中禁用切换，空态可打开右侧助手', () => {
  const page = source['MissionControlPage.tsx']
  assert.match(page, /state\.conversations/)
  assert.match(page, /actions\.selectConversation/)
  assert.match(page, /disabled=\{switchLocked\}/)
  assert.match(page, /有会话正在回复，结束后才能切换/)
  assert.match(page, /onOpenAssistant/)
  assert.match(page, /openAssistant\(draft \? \{ draft \} : undefined\)/)
  assert.match(page, /打开右侧助手/)
  assert.match(page, /initialView/)
})

test('轮询：页面可见每 4s、可见性监听、清理 timer/abort/忽略旧代次', () => {
  const hook = source['useTeamSnapshot.ts']
  assert.match(hook, /TEAM_POLL_INTERVAL_MS\s*=\s*4000/)
  assert.match(hook, /document\.visibilityState === 'hidden'/)
  assert.match(hook, /addEventListener\('visibilitychange', onVisibility\)/)
  assert.match(hook, /removeEventListener\('visibilitychange', onVisibility\)/)
  assert.match(hook, /clearTimeout\(timer\)/)
  assert.match(hook, /controller\?\.abort\(\)/)
  assert.match(hook, /seq !== requestSeq/)
  assert.match(hook, /stale:\s*prev\.snapshot !== null/)
  assert.match(hook, /setTimeout\(/)
})

test('工作群：留言与发给总管分离、收件范围预览、未知结果不自动重发、不伪造回复', () => {
  const page = source['MissionControlPage.tsx']
  assert.match(page, /发送到当前真实根会话（由总管转交）/)
  assert.match(page, /不会自动再调用右侧助手提交/)
  assert.match(page, /isUncertainTeamFailure\(caught\)/)
  assert.match(page, /setSendPendingNotice\(true\)/)
  assert.match(page, /setNotePendingNotice\(true\)/)
  assert.match(page, /reuseAttemptRequestId/)
  assert.match(page, /attemptConfirmedBySnapshot/)
  assert.match(page, /未自动生成回复/)
  assert.match(page, /“留言”只做本地保存/)
  assert.match(page, /来自右侧当前会话/)
  assert.doesNotMatch(page, /constructReply|fakeReply|appendAgentMessage/)
})

test('3D：真实 Three.js、WebGL2 检测、按需渲染与暂停、资源释放、回退成员卡', () => {
  const scene = source['space-scene.ts']
  const stage = source['SpaceStage.tsx']
  assert.match(scene, /from 'three'/)
  assert.match(scene, /OrbitControls/)
  assert.match(scene, /new WebGLRenderer/)
  assert.match(scene, /getContext\('webgl2'/)
  assert.match(scene, /requestAnimationFrame/)
  assert.match(scene, /cancelAnimationFrame/)
  assert.match(scene, /controls\.dispose\(\)/)
  assert.match(scene, /renderer\.dispose\(\)/)
  assert.match(scene, /disposable\.dispose\(\)/)
  assert.match(scene, /ResizeObserver/)
  assert.match(scene, /visibilitychange/)
  assert.match(scene, /addEventListener\('blur'/)
  assert.match(scene, /addEventListener\('focus'/)
  assert.match(scene, /webglcontextlost/)
  assert.match(scene, /prefers-reduced-motion: reduce/)
  assert.match(scene, /assignSeats\(/)
  assert.doesNotMatch(scene, /\.slice\(0,\s*7\)|seven|sevenMembers|GHOST/i)
  assert.match(stage, /createSpaceScene/)
  assert.match(stage, /回退为平面成员卡/)
  assert.match(stage, /!hasMembers/)
  assert.match(page_of('SpaceStage.tsx'), /aria-pressed/)
})

function page_of(name) {
  return source[name] ?? ''
}

test('样式：仅 mission-* 作用域、全部颜色来自本仓 var 令牌、无渐变/字面色值', () => {
  assert.ok(css.length > 2000, 'mission.css 应存在且非空')
  assert.match(css, /\.mission-root\s*\{/)
  assert.match(css, /--m-fg:\s*var\(--foreground\)/)
  assert.match(css, /--m-primary:\s*var\(--primary\)/)
  assert.match(css, /--m-border:\s*var\(--border\)/)
  assert.equal(css.match(/(^|\n)\s*(:root|html|body|\*)\s*\{/), null, '不得出现全局裸选择器')
  assert.equal(css.match(/#[0-9a-fA-F]{3,8}\b/), null, '不得写死十六进制颜色')
  assert.equal(css.match(/\brgba?\(|\bhsla?\(/), null, '不得写死 rgb/hsl 颜色')
  assert.equal(css.match(/gradient\(/i), null, '不得使用渐变')
  for (const line of css.split('\n')) {
    if (line.includes('color-mix(')) {
      assert.ok(line.includes('var(--'), `color-mix 必须混用主题令牌：${line.trim()}`)
    }
  }
  for (const line of css.split('\n')) {
    const match = line.match(/var\((--[a-zA-Z0-9-]+)/g)
    if (!match) continue
    for (const token of match) {
      assert.ok(
        token.startsWith('var(--m-') ||
          ['var(--foreground', 'var(--background', 'var(--card', 'var(--border', 'var(--input', 'var(--muted', 'var(--primary', 'var(--accent', 'var(--destructive', 'var(--secondary', 'var(--ring'].some((allowed) => token.startsWith(allowed)),
        `使用了未登记的令牌 ${token}`,
      )
    }
  }
  assert.match(css, /@media \(max-width: 760px\)/, '需要窄屏布局')
  assert.match(css, /prefers-reduced-motion: reduce/, '需要减少动效')
  assert.match(css, /color-mix\(in srgb, var\(--m-card\)/, '需要兼容深浅色令牌')
})

test('可访问性与安全性：按钮 aria-label/pressed、状态 role、无危险 HTML', () => {
  assert.match(allCode, /aria-pressed=/)
  assert.match(allCode, /aria-label=/)
  assert.match(allCode, /role="status"/)
  assert.match(allCode, /role="alert"/)
  assert.match(allCode, /role="tablist"/)
  assert.match(allCode, /role="tabpanel"/)
  assert.match(allCode, /aria-selected=/)
  assert.ok(!allCode.includes('dangerouslySetInnerHTML'))
  // 3D 标签使用 textContent 写入，不拼 HTML。
  assert.match(source['space-scene.ts'], /label\.textContent =/)
})
