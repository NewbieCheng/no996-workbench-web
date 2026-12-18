import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, unlinkSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { build } from 'esbuild'

const root = fileURLToPath(new URL('../../..', import.meta.url))

async function loadBundle() {
  const uiRoot = join(root, 'packages', 'ui', 'src')
  const entry = [
    "import { renderToStaticMarkup } from 'react-dom/server'",
    "import MissionControlPage from './src/features/mission/MissionControlPage.tsx'",
    "import { LocalAssistantProvider, LocalAssistantStore } from './src/features/ai-assistant/index.ts'",
    'export { renderToStaticMarkup, MissionControlPage, LocalAssistantProvider, LocalAssistantStore }',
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
    stdin: { contents: entry, resolveDir: root, loader: 'tsx', sourcefile: 'mission-render-entry.tsx' },
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    jsx: 'automatic',
    write: false,
    outfile: 'mission-render-smoke.mjs',
    loader: { '.css': 'empty', '.webp': 'dataurl' },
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
      'three',
      'three/addons/*',
      '@deepseek-ai/*',
    ],
    logLevel: 'silent',
  })
  const outfile = join(root, 'tests', 'local', 'mission', `.render-smoke-${process.pid}.mjs`)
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

function buttonFor(markup, text) {
  for (const match of markup.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
    const label = match[2].replace(/<[^>]*>/g, '').trim()
    if (label === text) return match[0]
  }
  assert.fail(`找不到按钮：${text}`)
}

test('React SSR 冒烟：无会话空态、工作群禁发说明、团队模板与真实成员分组', async (t) => {
  const { mod, outfile } = await loadBundle()
  t.after(() => {
    try {
      unlinkSync(outfile)
    } catch {}
  })
  const { renderToStaticMarkup, MissionControlPage, LocalAssistantProvider, LocalAssistantStore } = mod
  const reactModule = await import('react')
  const React = reactModule.default ?? reactModule
  // SSR 不运行 effect，不会访问网络；空客户端只用于构造 Provider 所需 store。
  const store = new LocalAssistantStore({})
  const render = (props) =>
    renderToStaticMarkup(
      React.createElement(
        LocalAssistantProvider,
        { store },
        React.createElement(MissionControlPage, props ?? null),
      ),
    )

  // 1) 总控台 / 平面空态：真实空态 + 打开右侧助手 + 诚实的来源 Badge。
  const board = render()
  assert.match(board, /总控台/)
  assert.match(board, /平面指挥/)
  assert.match(board, /3D 空间/)
  assert.match(board, /工作群/)
  assert.match(board, /我的团队/)
  assert.match(board, /请选择主会话/)
  assert.match(board, /打开右侧助手/)
  assert.match(board, /尚未观察/)
  assert.match(board, /尚未更新/)
  assert.match(board, /原始|真实会话/)
  assert.ok(!board.includes('乔木'), '不得出现固定演示人名')
  assert.ok(!board.includes('演示任务'), '不得出现演示任务')
  assert.ok(board.includes('aria-label="选择当前真实会话"'))
  assert.ok(!board.includes('aria-pressed="true"'), '空态不应有被选中的真实对象')

  // 2) 工作群空态：带说明的禁发、留言/发给总管分离、收件范围预览、最近活动条。
  const group = render({ initialView: 'group' })
  assert.match(group, /项目工作群/)
  assert.match(group, /群输入/)
  assert.match(group, /textarea/)
  assert.ok(buttonFor(group, '发给总管').includes('disabled=""'), '无会话时发给总管禁用')
  assert.match(group, /请先选择主会话/)
  assert.match(group, /发送到当前真实根会话（由总管转交）/)
  assert.match(group, /不会自动再调用右侧助手提交/)
  assert.match(group, /最近活动/)
  assert.match(group, /暂无群消息/)
  assert.match(group, /不伪造 Agent 群发言/)
  assert.ok(!group.includes('乔木'))

  // 3) 我的团队：真实成员与岗位模板明确分组；模板是静态可选清单。
  const team = render({ initialView: 'team' })
  assert.match(team, /我的团队/)
  assert.match(team, /真实成员/)
  assert.match(team, /岗位模板/)
  assert.match(team, /不是成员/)
  assert.match(team, /尚无可用团队快照/)
  assert.match(team, /不会出现在活跃名单里/)
  assert.match(team, /带为群留言草稿/)
  assert.match(team, /本地静态/)
  for (const title of ['总管', '写作', '审核', '产品策划', '视觉设计', '电商转化', '私域销售']) {
    assert.ok(team.includes(title), `岗位模板应包含 ${title}`)
  }
  assert.equal(team.split('aria-label="将岗位模板“').length - 1, 7, '七个静态岗位模板可带为草稿')
  assert.ok(!team.includes('运行中'), '无快照时模板不应伪造运行状态')
  assert.ok(!team.includes('乔木'), '岗位模板不写死样例人名')

  // 4) 3D 视图无会话：给出选择真实主会话的空态，不渲染演示工位。
  const space = render({ initialView: 'space' })
  assert.match(space, /mission-root--space/)
  assert.match(space, /请选择主会话/)
  assert.match(space, /打开右侧助手/)
  assert.ok(!space.includes('乔木'))
  assert.ok(!space.includes('mission-seat-label'))
})
