import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, normalize, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  MOMENTS_CATEGORIES,
  QUICK_IDEAS,
  QUICK_INITIAL_WORKS,
  QUICK_SAMPLE_MATERIALS,
  QUICK_VOICE_SAMPLE,
  SAMPLE_PERSONAS,
  buildMonthGrid,
  formatDayLabel,
  formatWeekLabel,
  shiftMonth,
  shiftWeekStart,
  weekRangeOf,
  weekdayLabel,
} from '../../../src/features/moments/ui-reference/fixtures.ts'
import {
  buildCalendarIndex,
  buildExportPreview,
  buildQuickDraft,
  clampVersionIndex,
  configStepLabel,
  contentsForDate,
  createInitialMomentsState,
  currentDrawerContent,
  dayStatusLabel,
  getActiveWeekContents,
  getVersionMeta,
  getWeekView,
  itemsForDate,
  momentsReferenceReducer,
  resolveContentBody,
  resolveDayStatus,
  resolveDisplayBody,
  validateConfigAll,
  validateConfigStep,
} from '../../../src/features/moments/ui-reference/model.ts'
import type { MomentsAction } from '../../../src/features/moments/ui-reference/model.ts'
import type { MomentsRefState } from '../../../src/features/moments/ui-reference/types.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const FEATURE_DIR = 'src/features/moments/ui-reference'

function apply(state: MomentsRefState, ...actions: MomentsAction[]): MomentsRefState {
  return actions.reduce((current, action) => momentsReferenceReducer(current, action), state)
}

function read(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), 'utf8')
}

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
}

function listFiles(dir: string, base = dir): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...listFiles(full, base))
    else out.push(relative(base, full).replace(/\\/g, '/'))
  }
  return out
}

function stripCommentsForImports(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => line.replace(/(^|[^:'"`])\/\/.*$/, '$1'))
    .join('\n')
}

function extractImports(source: string): string[] {
  const cleaned = stripCommentsForImports(source)
  const fromImports = [...cleaned.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)].map((match) => match[1]!)
  const sideEffects = [...cleaned.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)].map((match) => match[1]!)
  return [...new Set([...fromImports, ...sideEffects])]
}

/* -------------------------------------------------------------------------- */
/* 静态边界：只改本目录、只用共享只读底座与本仓样式令牌，不触碰旧服务 / 网络 / 存储   */
/* -------------------------------------------------------------------------- */

test('U9 源文件只依赖 React、图标、共享只读 ui-reference 与本目录样式/模型', () => {
  const files = listFiles(join(ROOT, FEATURE_DIR))
  assert.ok(files.includes('MomentsReferencePage.tsx'))
  assert.ok(files.includes('model.ts'))
  assert.ok(files.includes('types.ts'))
  assert.ok(files.includes('fixtures.ts'))
  assert.ok(files.includes('moments-reference.css'))
  assert.ok(files.some((file) => file.startsWith('views/') && file.endsWith('.tsx')))

  const allowedExternal = new Set(['react', 'lucide-react', '../../../local/ui-reference/index.ts'])
  for (const relativePath of files) {
    if (!/\.(ts|tsx)$/.test(relativePath)) continue
    const fullRelative = `${FEATURE_DIR}/${relativePath}`
    const source = read(fullRelative)
    for (const specifier of extractImports(source)) {
      if (allowedExternal.has(specifier)) continue
      if (specifier === './moments-reference.css' && relativePath === 'MomentsReferencePage.tsx') continue
      if (specifier.startsWith('./') || specifier.startsWith('../')) {
        const resolved = normalize(join(dirname(fullRelative), specifier)).replace(/\\/g, '/')
        assert.ok(
          resolved.startsWith(FEATURE_DIR) || resolved === 'src/local/ui-reference/index.ts',
          `${fullRelative} 的相对导入 ${specifier} 越出允许目录（${resolved}）`,
        )
        continue
      }
      assert.fail(`${fullRelative} 出现未允许的依赖：${specifier}`)
    }
  }

  const pageSource = read(`${FEATURE_DIR}/MomentsReferencePage.tsx`)
  assert.ok(pageSource.includes('export default function MomentsReferencePage('))
  assert.ok(pageSource.includes('MomentsReferencePageProps = {}'))
  assert.ok(pageSource.includes("import './moments-reference.css'"))
  assert.ok(pageSource.includes('onNotice(state.notice)'))
})

test('U9 源码不调用旧 Agent / API / 存储 / 网络 / 真实生成 / 剪贴板 / 下载', () => {
  const files = listFiles(join(ROOT, FEATURE_DIR)).filter((file) => /\.(ts|tsx)$/.test(file))
  const combined = files.map((file) => stripComments(read(`${FEATURE_DIR}/${file}`))).join('\n')

  const forbidden: Array<[string, RegExp]> = [
    ['fetch', /\bfetch\s*\(/],
    ['XMLHttpRequest', /\bXMLHttpRequest\b/],
    ['WebSocket', /\bWebSocket\b/],
    ['EventSource', /\bEventSource\b/],
    ['sendBeacon', /\bsendBeacon\b/],
    ['localStorage', /\blocalStorage\b/],
    ['sessionStorage', /\bsessionStorage\b/],
    ['indexedDB', /\bindexedDB\b/],
    ['document.cookie', /\bdocument\.cookie\b/],
    ['FileReader', /\bFileReader\b/],
    ['createObjectURL', /\bcreateObjectURL\b/],
    ['showSaveFilePicker', /\bshowSaveFilePicker\b/],
    ['showOpenFilePicker', /\bshowOpenFilePicker\b/],
    ['navigator.clipboard', /\bnavigator\.clipboard\b/],
    ['navigator.mediaDevices', /\bnavigator\.mediaDevices\b/],
    ['SpeechRecognition', /\bSpeechRecognition\b/],
    ['execCommand', /\bexecCommand\b/],
    ['window.confirm', /\bwindow\.confirm\b/],
    ['window.open', /\bwindow\.open\b/],
    ['dangerouslySetInnerHTML', /\bdangerouslySetInnerHTML\b/],
    ['innerHTML', /\binnerHTML\b/],
    ['eval', /\beval\s*\(/],
    ['new Function', /\bnew Function\b/],
    ['file input', /type\s*=\s*['"]file['"]/],
    ['new Blob', /\bnew Blob\s*\(/],
    ['download attribute', /\bdownload\s*=/],
    ['downloadText', /\bdownloadText\b/],
    ['copyText', /\bcopyText\b/],
    ['old services', /(?:@\/services|src\/services|@\/api|src\/api|services\/moments|idb-repository|moments-store)/],
    ['old agent / tasks', /(?:@\/agent|src\/agent|createAgentClients|runMoments|generateWithCodex|writeReplica|analyzeReplica|creation-context\/codex|workbench-tasks)/],
    ['old auth / home', /(?:@\/auth|AuthProvider|src\/auth|features\/home)/],
    ['old toast', /from\s+['"][^'"]*\/toast['"]/],
    ['@no996/ui', /from\s+['"]@no996\//],
  ]
  for (const [name, pattern] of forbidden) {
    assert.equal(pattern.test(combined), false, `不得使用 ${name}`)
  }

  // 注释里允许提到旧模型/服务，但不得以导入形式出现。
  for (const file of files) {
    for (const specifier of extractImports(read(`${FEATURE_DIR}/${file}`))) {
      assert.equal(
        /services|api|agent|auth|moments-store|idb|toast|browser|store/.test(specifier),
        false,
        `${file} 不得导入旧业务路径：${specifier}`,
      )
    }
  }
})

test('U9 model.ts / fixtures.ts 为纯函数模块：无 React、无 DOM、无计时器、无随机数', () => {
  const modelSource = stripComments(read(`${FEATURE_DIR}/model.ts`))
  const fixturesSource = stripComments(read(`${FEATURE_DIR}/fixtures.ts`))
  const typesSource = stripComments(read(`${FEATURE_DIR}/types.ts`))

  assert.equal(/\b(?:react|lucide-react|window|document|navigator)\b/.test(modelSource), false)
  assert.equal(/\b(?:setTimeout|setInterval|requestAnimationFrame|queueMicrotask)\s*\(/.test(modelSource), false)
  assert.equal(/\b(?:new Date|Date\.now|Math\.random)\b/.test(modelSource), false)
  assert.equal(/\b(?:window|document|navigator|localStorage|sessionStorage|indexedDB)\b/.test(fixturesSource), false)
  assert.equal(/\b(?:setTimeout|setInterval|Date\.now|Math\.random)\b/.test(fixturesSource), false)
  assert.equal(/\b(?:react|lucide-react)\b/.test(fixturesSource + typesSource), false)
  assert.equal(/\b(?:fetch|XMLHttpRequest|WebSocket)\b/.test(modelSource + fixturesSource + typesSource), false)

  // 模型只从共享 ui-reference 取预览提示纯函数，不取任何业务数据或服务。
  assert.deepEqual(extractImports(read(`${FEATURE_DIR}/model.ts`)).filter((item) => !item.startsWith('./') && !item.startsWith('../')), [])
  assert.deepEqual(extractImports(read(`${FEATURE_DIR}/types.ts`)).filter((item) => !item.startsWith('./') && !item.startsWith('../')), [])
  assert.deepEqual(
    [...new Set(extractImports(read(`${FEATURE_DIR}/fixtures.ts`)).filter((item) => item.startsWith('../')))],
    ['../../../local/ui-reference/index.ts'],
  )
})

test('U9 样式全部限定在 .moments-ref 下，仅用本仓令牌且无外网资源', () => {
  const css = stripComments(read(`${FEATURE_DIR}/moments-reference.css`))
  assert.equal(/@import\b/i.test(css), false)
  assert.equal(/url\(\s*['"]?https?:/i.test(css), false)
  assert.equal(/url\(\s*['"]?\/\//i.test(css), false)
  assert.ok(css.includes('var(--primary)'))
  assert.ok(css.includes('var(--border)'))
  assert.ok(css.includes('var(--card)'))
  assert.ok(css.includes('var(--foreground)'))
  assert.ok(css.includes('var(--muted-foreground)'))

  // 去掉 keyframes 内层（只包含百分比帧），其余每个选择器都必须以 .moments-ref 开头。
  const withoutKeyframes = css.replace(/@keyframes\s+[\w-]+\s*\{[\s\S]*?\n\}/g, '')
  const selectors: string[] = []
  for (const match of withoutKeyframes.matchAll(/([^{}]+)\{/g)) {
    const raw = match[1]!.trim()
    if (!raw || raw.startsWith('@')) continue
    for (const part of raw.split(',')) {
      const selector = part.trim()
      if (selector) selectors.push(selector)
    }
  }
  assert.ok(selectors.length > 80, `应包含完整页面样式（实际选择器 ${selectors.length} 个）`)
  for (const selector of selectors) {
    assert.ok(
      selector.startsWith('.moments-ref'),
      `样式选择器必须限定在 .moments-ref 下：${selector}`,
    )
  }
  for (const forbidden of [/^(?:html|body|:root)\b/m, /\.wb-page-area\b/, /\.lw-/, /\.ai-edit-popover\b/]) {
    assert.equal(forbidden.test(withoutKeyframes), false, `不得覆盖壳层或全局选择器 ${forbidden}`)
  }
  assert.equal(/\.moments-ref\s*\{[^}]*position\s*:\s*fixed/.test(css), false)
})

/* -------------------------------------------------------------------------- */
/* 样例、日期与初始状态                                                       */
/* -------------------------------------------------------------------------- */

test('U9 初始状态：补丁 05 默认快捷创作，周排期覆盖 ready / planned / generating / failed / empty', () => {
  const state = createInitialMomentsState()
  assert.equal(state.view, 'quick')
  assert.equal(state.anchorWeekStart, '2026-12-14')
  assert.equal(state.activeDate, '2026-12-15')
  assert.equal(state.personaId, 'persona-owner')
  assert.equal(state.quick.productId, 'demo-product')
  assert.equal(state.quick.works.length, QUICK_INITIAL_WORKS.length)
  assert.equal(state.quick.works.length, 2)
  assert.equal(state.quick.materials.length, 0)
  assert.equal(state.quick.result, null)
  assert.equal(state.calendar.open, false)
  assert.equal(state.drawer.contentId, null)

  const week = getWeekView(state)
  assert.ok(week)
  assert.equal(week!.week.status, 'confirmed')
  assert.equal(week!.scheduledDays, 5)
  assert.equal(week!.generatedDays, 1)
  assert.deepEqual(weekRangeOf(state.anchorWeekStart).dates, [
    '2026-12-14',
    '2026-12-15',
    '2026-12-16',
    '2026-12-17',
    '2026-12-18',
    '2026-12-19',
    '2026-12-20',
  ])
  const statuses = weekRangeOf(state.anchorWeekStart).dates.map((date) =>
    resolveDayStatus(itemsForDate(week, date), contentsForDate(week, date)),
  )
  assert.deepEqual(statuses, ['planned', 'ready', 'failed', 'planned', 'generating', 'empty', 'empty'])
  assert.deepEqual(
    weekRangeOf(state.anchorWeekStart).dates.map((date) => dayStatusLabel(resolveDayStatus(itemsForDate(week, date), contentsForDate(week, date)))),
    ['待生成', '已出稿', '生成失败', '待生成', '生成中', '暂无排期', '暂无排期'],
  )
  assert.equal(itemsForDate(week, '2026-12-14').length, 2)
  assert.equal(contentsForDate(week, '2026-12-15').length, 2)
  assert.equal(contentsForDate(week, '2026-12-15')[0]!.versions.length, 3)
  assert.equal(contentsForDate(week, '2026-12-15')[0]!.usedMock, true)
  assert.equal(contentsForDate(week, '2026-12-15')[0]!.currentVersion, 1)
  assert.equal(contentsForDate(week, '2026-12-15')[1]!.manuallyEdited, true)
  assert.equal(getActiveWeekContents(state).length, 2)

  const index = buildCalendarIndex(state.weeks)
  assert.equal(index.byDate['2026-12-15']!.status, 'ready')
  assert.equal(index.byDate['2026-12-16']!.status, 'failed')
  assert.equal(index.byDate['2026-12-17']!.status, 'planned')
  assert.equal(index.byDate['2026-12-18']!.status, 'generating')
  assert.equal(index.byDate['2026-12-19'], undefined)
  assert.deepEqual(index.byWeekStart['2026-12-14'], {
    weekStart: '2026-12-14',
    weekEnd: '2026-12-20',
    status: 'confirmed',
    scheduledDays: 5,
    generatedDays: 1,
    confirmed: true,
  })
  // 上一周历史记录与下一周草稿也进入月历索引。
  assert.equal(index.byWeekStart['2026-12-07']!.generatedDays, 2)
  assert.equal(index.byWeekStart['2026-12-07']!.scheduledDays, 3)
  assert.equal(index.byWeekStart['2026-12-07']!.confirmed, true)
  assert.equal(index.byWeekStart['2026-12-21']!.status, 'draft')
  assert.equal(index.byWeekStart['2026-12-21']!.generatedDays, 0)
  assert.equal(index.byWeekStart['2026-12-21']!.scheduledDays, 2)
})

test('U9 初始状态每次返回独立深拷贝：修改一份不影响另一份与下一份', () => {
  const first = createInitialMomentsState()
  const second = createInitialMomentsState()
  first.weeks['2026-12-14']!.items[0]!.topic = '本地改写的选题'
  first.weeks['2026-12-14']!.contents[0]!.versions[0] = '本地改写正文'
  first.quick.works[0]!.input = '本地改写作品'
  first.quick.materials.push({ id: 'local', kind: 'link', label: 'https://local.example' })
  assert.notEqual(second.weeks['2026-12-14']!.items[0]!.topic, '本地改写的选题')
  assert.notEqual(second.weeks['2026-12-14']!.contents[0]!.versions[0], '本地改写正文')
  assert.notEqual(second.quick.works[0]!.input, '本地改写作品')
  const fresh = createInitialMomentsState()
  assert.equal(fresh.weeks['2026-12-14']!.items[0]!.topic, '周一开工：这周最想搞定的一件事是什么？')
  assert.equal(fresh.quick.materials.length, 0)
  assert.equal(first.weeks['2026-12-14']!.items[0]!.topic, '本地改写的选题')
})

test('U9 日期与月历工具：周边界、跨年月份与 6×7 月历格子', () => {
  assert.equal(weekRangeOf('2026-12-17').weekStart, '2026-12-14')
  assert.equal(weekRangeOf('2026-12-17').weekEnd, '2026-12-20')
  assert.equal(weekRangeOf('2026-12-20').weekStart, '2026-12-14')
  assert.equal(weekRangeOf('2026-12-21').weekStart, '2026-12-21')
  assert.equal(shiftWeekStart('2026-12-14', 2), '2026-12-28')
  assert.equal(shiftWeekStart('2026-12-14', -1), '2026-12-07')
  assert.equal(weekdayLabel('2026-12-17'), '周四')
  assert.equal(weekdayLabel('2026-12-20'), '周日')
  assert.equal(formatDayLabel('2026-12-17'), '12-17')
  assert.equal(formatWeekLabel('2026-12-14', '2026-12-20'), '12月14日 - 12月20日')
  assert.equal(formatWeekLabel('2026-12-28', '2027-01-03'), '2026年12月28日 - 2027年1月3日')
  assert.deepEqual(shiftMonth(2026, 12, 1), { year: 2027, month: 1 })
  assert.deepEqual(shiftMonth(2027, 1, -1), { year: 2026, month: 12 })

  const grid = buildMonthGrid(2026, 12)
  assert.equal(grid.length, 42)
  assert.equal(grid[0]!.inMonth, false)
  assert.equal(grid[0]!.date, null)
  const dec1 = grid.find((cell) => cell.date === '2026-12-01')
  assert.ok(dec1)
  assert.equal(dec1!.weekStart, '2026-11-30')
  const dec17 = grid.find((cell) => cell.date === '2026-12-17')
  assert.ok(dec17)
  assert.equal(dec17!.day, 17)
  assert.equal(dec17!.weekStart, '2026-12-14')
  assert.equal(buildMonthGrid(2027, 1).filter((cell) => cell.inMonth).length, 31)
})

test('U9 共享样例形状：六个内容类型、两个人设、三条示例素材、四条灵感与两件作品', () => {
  assert.deepEqual(
    MOMENTS_CATEGORIES.map((item) => item.id),
    ['tips', 'opinion', 'case', 'product', 'daily', 'promo'],
  )
  for (const category of MOMENTS_CATEGORIES) {
    assert.ok(category.name.length > 2)
    assert.ok(category.suitableFor.length > 4)
    assert.ok(category.structure.includes('→'))
  }
  assert.equal(SAMPLE_PERSONAS.length, 2)
  assert.ok(SAMPLE_PERSONAS.every((persona) => persona.name.includes('示例人设') && persona.tone && persona.samples))
  assert.ok(QUICK_SAMPLE_MATERIALS.length >= 3)
  assert.ok(QUICK_SAMPLE_MATERIALS.every((item) => item.label.endsWith('.txt') || item.label.endsWith('.md')))
  assert.ok(QUICK_IDEAS.length >= 3)
  assert.ok(QUICK_VOICE_SAMPLE.length > 10)
  assert.equal(QUICK_INITIAL_WORKS.length, 2)
  assert.ok(QUICK_INITIAL_WORKS.every((work) => work.id.startsWith('qw-sample-') && work.variants.length >= 1))
})

/* -------------------------------------------------------------------------- */
/* 快捷创作                                                                  */
/* -------------------------------------------------------------------------- */

test('U9 快捷创作校验：空输入、只有链接、切换产品/人设、素材添加与移除', () => {
  let state = createInitialMomentsState()
  state = apply(state, { type: 'quick-generate' })
  assert.equal(state.quick.generating, false)
  assert.match(state.quick.error, /先写下今天想说的内容/)

  state = apply(state, { type: 'quick-pick-idea' })
  assert.equal(state.quick.input, QUICK_IDEAS[0])
  assert.equal(state.quick.pickIdeaIndex, 1)
  assert.equal(state.notice?.kind, 'preview')
  assert.match(state.notice!.text, /UI 预览/)
  assert.match(state.notice!.text, /未连接真实服务/)
  state = apply(state, { type: 'quick-pick-idea' })
  assert.equal(state.quick.input, QUICK_IDEAS[1])
  state = apply(state, { type: 'dismiss-notice' })
  assert.equal(state.notice, null)

  // 上传示例素材（不打开文件选择器）
  state = apply(state, { type: 'quick-toggle-tool', tool: 'upload' })
  assert.equal(state.quick.toolPanel, 'upload')
  state = apply(state, { type: 'quick-add-material', materialId: 'note-store' })
  assert.equal(state.quick.materials.length, 1)
  assert.equal(state.quick.materials[0]!.kind, 'file')
  assert.equal(state.quick.materials[0]!.label, '客户沟通记录.txt')
  assert.match(state.quick.materials[0]!.content!, /客户常问：AI 写出来会不会不像我/)
  state = apply(state, { type: 'quick-add-material', materialId: 'note-store' })
  assert.match(state.quick.error, /已经在本次素材里/)
  assert.equal(state.quick.materials.length, 1)

  // 语音只写入预置转写文本
  state = apply(state, { type: 'quick-toggle-tool', tool: 'voice' })
  assert.equal(state.quick.toolPanel, 'voice')
  state = apply(state, { type: 'quick-add-voice-sample' })
  assert.equal(state.quick.toolPanel, null)
  assert.ok(state.quick.input.includes(QUICK_VOICE_SAMPLE))
  assert.match(state.notice!.text, /未请求麦克风权限/)

  // 链接：空、非 http(s)、合法占位、阻止读取正文
  state = apply(state, { type: 'quick-input', value: '' }, { type: 'quick-toggle-link' })
  assert.equal(state.quick.linkOpen, true)
  state = apply(state, { type: 'quick-add-link' })
  assert.match(state.quick.error, /请先粘贴链接地址/)
  state = apply(state, { type: 'quick-link-change', value: 'ftp://example.com/a' }, { type: 'quick-add-link' })
  assert.match(state.quick.error, /http:\/\/ 或 https:\/\//)
  state = apply(state, { type: 'quick-link-change', value: 'https://example.com/post/1' }, { type: 'quick-add-link' })
  assert.equal(state.quick.error, '')
  assert.equal(state.quick.linkOpen, false)
  assert.equal(state.quick.materials.some((item) => item.kind === 'link' && item.label === 'https://example.com/post/1'), true)
  state = apply(state, { type: 'quick-generate' })
  assert.equal(state.quick.generating, false)
  assert.match(state.quick.error, /暂时无法读取链接正文/)
  const linkId = state.quick.materials.find((item) => item.kind === 'link')!.id
  state = apply(state, { type: 'quick-remove-material', id: linkId })
  assert.equal(state.quick.materials.some((item) => item.kind === 'link'), false)
  assert.match(state.notice!.text, /移除素材/)

  // 选择产品/人设会清空上次结果并取消示例进行中状态
  state = apply(state, { type: 'quick-input', value: '测试素材' }, { type: 'quick-generate' })
  assert.equal(state.quick.generating, true)
  state = apply(state, { type: 'quick-product', productId: 'missing-materials-product' })
  assert.equal(state.quick.generating, false)
  assert.equal(state.quick.result, null)
  assert.match(state.notice!.text, /还没有示例母文档/)
  const missingNotice = state.notice!.text
  assert.match(missingNotice, /切换产品记忆/)
  state = apply(state, { type: 'quick-generate' })
  state = apply(state, { type: 'select-persona', id: null })
  assert.equal(state.personaId, null)
  assert.equal(state.quick.generating, false)
  assert.equal(state.quick.result, null)
})

test('U9 快捷创作：灵感 → 生成中 → 三版示例结果 → 存为作品 / 删除记录（仅本地内存）', () => {
  let state = createInitialMomentsState()
  const initialWorkCount = state.quick.works.length
  state = apply(
    state,
    { type: 'quick-pick-idea' },
    { type: 'quick-add-material', materialId: 'note-label' },
    { type: 'quick-generate' },
  )
  assert.equal(state.quick.generating, true)
  assert.equal(state.quick.result, null)
  assert.equal(state.view, 'quick')
  state = apply(state, { type: 'quick-generated' })
  assert.equal(state.quick.generating, false)
  const result = state.quick.result
  assert.ok(result)
  assert.equal(result!.generator, 'preview-sample')
  assert.equal(result!.productName, 'AI超级助理')
  assert.equal(result!.productId, 'demo-product')
  assert.equal(result!.frameworkName, '按素材默认模板')
  assert.equal(result!.personaUsed, true)
  assert.equal(result!.personaName, '四海（示例人设）')
  assert.equal(result!.materialCount, 1)
  assert.equal(result!.variants.length, 3)
  assert.equal(new Set(result!.variants.map((variant) => variant.angleTitle)).size, 3)
  for (const variant of result!.variants) {
    assert.ok(variant.text.length > 20)
    assert.ok(variant.angleTitle.length > 2)
  }
  assert.ok(result!.variants[0]!.text.includes(QUICK_IDEAS[0]!))
  assert.ok(result!.variants[0]!.text.includes('AI超级助理'))
  assert.ok(result!.variants[1]!.text.startsWith('换个角度说：'))
  assert.ok(result!.variants[1]!.imageSuggestion?.includes('场景'))
  assert.ok(result!.contextText.includes('【创作场景】朋友圈 · 快捷创作'))
  assert.ok(result!.contextText.includes('四海（示例人设）'))
  assert.ok(result!.contextText.includes('AI超级助理'))
  assert.equal(result!.contextText.includes('门店午后实拍观察'), false)
  assert.ok(result!.contextText.includes('产品资料要点.md'))
  assert.equal(state.notice?.kind, 'preview')
  assert.match(state.notice!.text, /生成朋友圈文案/)
  assert.match(state.notice!.text, /未调用任何模型/)

  state = apply(state, { type: 'quick-save-work' })
  assert.equal(state.quick.works.length, initialWorkCount + 1)
  assert.equal(state.quick.works[0]!.id, 'qw-local-1')
  assert.equal(state.quick.works[0]!.input, QUICK_IDEAS[0])
  assert.equal(state.quick.works[0]!.variants.length, 3)
  assert.equal(state.quick.works[0]!.createdAtLabel, '刚刚（示例）')
  assert.match(state.notice!.text, /存为示例作品/)
  assert.match(state.notice!.text, /刷新后恢复初始记录/)
  state = apply(state, { type: 'quick-save-work' })
  assert.equal(state.quick.works.length, initialWorkCount + 2)
  assert.equal(state.quick.works[0]!.id, 'qw-local-2')
  state = apply(state, { type: 'quick-delete-work', id: 'qw-local-2' })
  assert.equal(state.quick.works.length, initialWorkCount + 1)
  assert.match(state.notice!.text, /删除作品记录/)
  assert.match(state.notice!.text, /不删除任何真实数据/)

  // 不修改共享初始作品
  assert.equal(QUICK_INITIAL_WORKS.length, 2)
})

test('U9 快捷创作：内容类型影响三版切口；缺母文档产品不引用卖点；无产物不拼接产品', () => {
  let state = createInitialMomentsState()
  state = apply(state, { type: 'quick-input', value: '今天聊聊低糖饮料怎么选' }, { type: 'quick-category', categoryId: 'product' })
  state = apply(state, { type: 'quick-generate' }, { type: 'quick-generated' })
  assert.equal(state.quick.result!.frameworkName, '产品种草型')
  assert.deepEqual(state.quick.result!.variants.map((variant) => variant.angleTitle), ['场景代入版', '一个卖点版', '适合谁版'])
  assert.ok(state.quick.result!.contextText.includes('产品种草型'))
  assert.equal(state.quick.result!.variants[0]!.text.includes('赤藓糖醇'), false)
  assert.ok(state.quick.result!.variants[0]!.text.includes('本地部署的 AI超级助理'))

  // 切换到缺少母文档的产品：清除结果，不引用卖点
  state = apply(state, { type: 'quick-product', productId: 'missing-materials-product' })
  assert.equal(state.quick.result, null)
  state = apply(state, { type: 'quick-generate' }, { type: 'quick-generated' })
  assert.equal(state.quick.result!.productName, 'AI超级助理 · 待补资料版')
  assert.equal(state.quick.result!.variants[0]!.text, '今天聊聊低糖饮料怎么选')
  assert.ok(state.quick.result!.contextText.includes('尚未生成母文档'))
  assert.equal(state.quick.result!.variants.some((variant) => variant.text.includes('赤藓糖醇')), false)

  // 不关联产品
  state = apply(state, { type: 'quick-product', productId: '' })
  assert.equal(state.quick.result, null)
  state = apply(state, { type: 'quick-generate' }, { type: 'quick-generated' })
  assert.equal(state.quick.result!.productName, '自由创作')
  assert.equal(state.quick.result!.productId, '')

  // 无素材但已有输入可以直接生成；关闭人设后 context 标注未选择人设
  state = apply(state, { type: 'select-persona', id: null }, { type: 'quick-input', value: '今天试了一款新饮料' })
  state = apply(state, { type: 'quick-generate' }, { type: 'quick-generated' })
  assert.equal(state.quick.result!.personaUsed, false)
  assert.ok(state.quick.result!.contextText.includes('未选择人设卡'))
  assert.ok(state.quick.result!.variants[2]!.text.includes('慢一点也没关系'))

  // 只有素材也能生成，素材文本作为开头
  state = apply(state, { type: 'quick-input', value: '' }, { type: 'quick-add-material', materialId: 'note-tasting' })
  state = apply(state, { type: 'quick-generate' }, { type: 'quick-generated' })
  assert.ok(state.quick.result!.variants[0]!.text.startsWith('这周试了 3 条朋友圈'))
  assert.equal(state.quick.result!.materialCount, 1)
})

test('U9 快捷创作：矩阵/随机性关闭，直接拼装结果可重复且不修改输入状态', () => {
  const state = apply(
    createInitialMomentsState(),
    { type: 'quick-input', value: '周末小聚' },
    { type: 'quick-add-material', materialId: 'note-store' },
    { type: 'quick-category', categoryId: 'daily' },
  )
  const first = buildQuickDraft(state.quick, state.personaId)
  const second = buildQuickDraft(state.quick, state.personaId)
  assert.deepEqual(first, second)
  assert.equal(first.variants[0]!.angleTitle, '随手记录版')
  assert.equal(state.quick.result, null)
  first.variants[0]!.text = '外部修改'
  const third = buildQuickDraft(state.quick, state.personaId)
  assert.notEqual(third.variants[0]!.text, '外部修改')
})

/* -------------------------------------------------------------------------- */
/* 周总览 / 日历 / 加载 / 空态                                                */
/* -------------------------------------------------------------------------- */

test('U9 周总览与日历：切日期、翻周、月历翻月与选日、空周与打开日视图', () => {
  let state = createInitialMomentsState()
  state = apply(state, { type: 'open-overview' })
  assert.equal(state.view, 'overview')

  state = apply(state, { type: 'set-active-date', date: '2026-12-17' })
  assert.equal(state.activeDate, '2026-12-17')
  // 待生成日进入素材页
  state = apply(state, { type: 'open-day', date: '2026-12-17' })
  assert.equal(state.view, 'material')
  assert.equal(state.activeDate, '2026-12-17')
  // 已出稿日进入内容页
  state = apply(state, { type: 'open-overview' }, { type: 'open-day', date: '2026-12-15' })
  assert.equal(state.view, 'day-content')
  assert.equal(state.activeDate, '2026-12-15')
  // 生成失败日进入素材页重新生成
  state = apply(state, { type: 'regenerate-day', date: '2026-12-16' })
  assert.equal(state.view, 'material')
  assert.equal(state.activeDate, '2026-12-16')

  // 翻到下一周草稿，再翻到空周
  state = apply(state, { type: 'open-overview' }, { type: 'shift-week', delta: 1 })
  assert.equal(state.anchorWeekStart, '2026-12-21')
  assert.equal(state.activeDate, '2026-12-21')
  assert.equal(getWeekView(state)!.week.status, 'draft')
  assert.equal(state.view, 'overview')
  state = apply(state, { type: 'shift-week', delta: 1 })
  assert.equal(state.anchorWeekStart, '2026-12-28')
  assert.equal(getWeekView(state), null)
  // 空周打开周计划会提示先生成，不切视图
  state = apply(state, { type: 'open-plan' })
  assert.equal(state.view, 'overview')
  assert.equal(state.notice?.kind, 'error')
  assert.match(state.notice!.text, /还没有示例排期/)

  // 上一周空周再回到历史周有 2 条已出稿
  state = apply(state, { type: 'shift-week', delta: -3 })
  assert.equal(state.anchorWeekStart, '2026-12-07')
  assert.equal(getWeekView(state)!.week.status, 'confirmed')
  assert.equal(getWeekView(state)!.generatedDays, 2)

  // 月历
  state = apply(createInitialMomentsState(), { type: 'open-overview' }, { type: 'open-calendar' })
  assert.deepEqual(state.calendar, { open: true, year: 2026, month: 12 })
  state = apply(state, { type: 'calendar-shift', delta: -1 })
  assert.deepEqual(state.calendar, { open: true, year: 2026, month: 11 })
  state = apply(state, { type: 'calendar-shift', delta: 2 })
  assert.deepEqual(state.calendar, { open: true, year: 2027, month: 1 })
  state = apply(state, { type: 'pick-date', date: '2026-12-22' })
  assert.equal(state.calendar.open, false)
  assert.equal(state.anchorWeekStart, '2026-12-21')
  assert.equal(state.activeDate, '2026-12-22')
  assert.equal(state.view, 'overview')
  // 选到无记录的日期：周为空，仍停留总览
  state = apply(state, { type: 'pick-date', date: '2027-01-05' })
  assert.equal(state.anchorWeekStart, '2027-01-04')
  assert.equal(state.activeDate, '2027-01-05')
  assert.equal(getWeekView(state), null)
  state = apply(state, { type: 'close-calendar' })
  assert.equal(state.calendar.open, false)

  // 从周排期打开月历选到已有周保持排期视图；选到空周回总览
  state = apply(createInitialMomentsState(), { type: 'open-plan' }, { type: 'open-calendar' }, { type: 'pick-date', date: '2026-12-22' })
  assert.equal(state.view, 'plan')
  assert.equal(state.anchorWeekStart, '2026-12-21')
  state = apply(state, { type: 'open-calendar' }, { type: 'pick-date', date: '2027-01-05' })
  assert.equal(state.view, 'overview')
  assert.equal(state.calendar.open, false)
})

test('U9 加载态 / 加载失败 / 空周示例切换与恢复', () => {
  let state = createInitialMomentsState()
  state = apply(state, { type: 'demo-loading' })
  assert.equal(state.view, 'overview')
  assert.equal(state.loadingStatus, 'loading')
  state = apply(state, { type: 'week-load-complete' })
  assert.equal(state.loadingStatus, 'loaded')
  assert.equal(state.loadingError, '')

  state = apply(state, { type: 'demo-load-error' })
  assert.equal(state.loadingStatus, 'error')
  assert.match(state.loadingError, /本周排期加载失败/)
  state = apply(state, { type: 'retry-load' })
  assert.equal(state.loadingStatus, 'loading')
  state = apply(state, { type: 'demo-load-error' }, { type: 'show-sample-week' })
  assert.equal(state.loadingStatus, 'loaded')
  assert.equal(state.loadingError, '')

  state = apply(createInitialMomentsState(), { type: 'demo-empty-week' })
  assert.equal(state.anchorWeekStart, '2026-12-28')
  assert.equal(state.activeDate, '2026-12-28')
  assert.equal(state.view, 'overview')
  assert.equal(getWeekView(state), null)
})

/* -------------------------------------------------------------------------- */
/* 配置向导与示例排期生成                                                      */
/* -------------------------------------------------------------------------- */

test('U9 周配置：打开时回填当前周记录，步骤切换、步进校验与预置填入', () => {
  let state = apply(createInitialMomentsState(), { type: 'open-config' })
  assert.equal(state.view, 'config')
  assert.equal(state.config.step, 0)
  assert.equal(state.config.form.mode, 'daily')
  assert.equal(state.config.form.productName, 'AI超级助理')
  assert.equal(state.config.form.activityName, '内容创作启动周（示例活动）')
  assert.equal(state.config.form.perWeek, 7)
  assert.equal(state.config.form.splitByDay, false)
  assert.match(state.config.form.businessPurpose, /让熟人先看到用 AI超级助理 做内容创作的真实过程/)
  assert.ok(state.config.form.coreTasks.length > 10)

  assert.deepEqual(validateConfigAll(state.config.form), [])
  state = apply(state, { type: 'config-next' })
  assert.equal(state.config.step, 1)
  state = apply(state, { type: 'config-next' })
  assert.equal(state.config.step, 2)
  state = apply(state, { type: 'config-prev' })
  assert.equal(state.config.step, 1)
  state = apply(state, { type: 'config-step', step: 9 })
  assert.equal(state.config.step, 1)
  assert.equal(configStepLabel(0), '规划模式')
  assert.equal(configStepLabel(2), '经营目标')

  // 第 1 步：转成主题推广周后，清空产品与活动应报错
  state = apply(state, { type: 'config-patch', patch: { mode: 'theme', productName: '', activityName: '' } })
  assert.match(validateConfigStep(0, state.config.form)[0]!, /至少填写主推产品或主推活动/)
  // 第 2 步：均匀发布 / 按天设置边界
  assert.match(validateConfigStep(1, { ...state.config.form, perWeek: 0 })[0]!, /1–28/)
  assert.match(validateConfigStep(1, { ...state.config.form, perWeek: 29 })[0]!, /1–28/)
  assert.match(validateConfigStep(1, { ...state.config.form, perWeek: 1.5 })[0]!, /1–28/)
  assert.deepEqual(validateConfigStep(1, { ...state.config.form, perWeek: 1 }), [])
  assert.match(validateConfigStep(1, { ...state.config.form, splitByDay: true, perDay: [1, 1] })[0]!, /每天发布条数/)
  assert.match(validateConfigStep(1, { ...state.config.form, splitByDay: true, perDay: [1, 1, 1, 1, 1, 1, 5] })[0]!, /每天发布条数/)
  assert.deepEqual(validateConfigStep(1, { ...state.config.form, splitByDay: true, perDay: [1, 1, 1, 1, 1, 1, 4] }), [])
  // 第 3 步：经营目的/核心任务为空
  assert.deepEqual(validateConfigStep(2, { ...state.config.form, businessPurpose: '  ', coreTasks: '' }), [
    '请填写本周经营目的。',
    '请填写本周核心任务。',
  ])
})

test('U9 周配置：错误提示、采用/关闭 AI 示例建议与填入示例配置', () => {
  let state = apply(createInitialMomentsState(), { type: 'open-config' })
  state = apply(state, { type: 'config-step', step: 2 }, { type: 'config-patch', patch: { businessPurpose: '', coreTasks: '' } })
  state = apply(state, { type: 'config-submit' })
  assert.equal(state.view, 'config')
  assert.equal(state.notice?.kind, 'error')
  assert.match(state.notice!.text, /请填写本周经营目的/)
  assert.equal(state.config.touched, true)
  assert.equal(state.config.step, 2)

  state = apply(state, { type: 'config-fill-example' })
  assert.equal(state.config.step, 2)
  assert.equal(state.config.form.mode, 'theme')
  assert.equal(state.config.form.businessPurpose.includes('AI超级助理'), true)
  assert.equal(validateConfigAll(state.config.form).length, 0)
  assert.match(state.notice!.text, /填入示例配置/)

  state = apply(state, { type: 'config-assist', field: 'businessPurpose' })
  assert.ok(state.config.assist)
  assert.equal(state.config.assist!.field, 'businessPurpose')
  const purposeSuggestion = state.config.assist!.suggestion
  assert.ok(purposeSuggestion.includes('AI超级助理'))
  state = apply(state, { type: 'config-assist-apply' })
  assert.equal(state.config.form.businessPurpose, purposeSuggestion)
  assert.equal(state.config.assist, null)
  assert.match(state.notice!.text, /采用示例润色建议/)
  state = apply(state, { type: 'config-assist', field: 'coreTasks' })
  state = apply(state, { type: 'config-assist-dismiss' })
  assert.equal(state.config.assist, null)

  // 用活动名称也可满足主题推广周目标校验
  state = apply(state, { type: 'config-patch', patch: { productName: '', activityName: '周末小聚' } })
  assert.deepEqual(validateConfigStep(0, state.config.form), [])
  assert.match(validateConfigStep(0, { ...state.config.form, mode: 'daily' })[0] ?? '', /^$/)
})

test('U9 周配置提交 → 运行中 → 示例排期草稿；再次确认变为已确认，数据只在内存', () => {
  let state = apply(
    createInitialMomentsState(),
    { type: 'open-config' },
    { type: 'config-fill-example' },
    { type: 'config-submit' },
  )
  assert.equal(state.view, 'running')
  assert.equal(state.running?.kind, 'plan')
  assert.equal(state.running?.stage, 0)
  assert.equal(state.running?.size, 5)
  assert.equal(state.running?.error, '')
  assert.equal(state.config.form.mode, 'theme')

  // 每次 tick 推进一步；最后一步自动完成并切到排期
  state = apply(state, { type: 'running-tick' })
  assert.equal(state.running?.stage, 1)
  state = apply(state, { type: 'running-tick' }, { type: 'running-tick' }, { type: 'running-tick' })
  assert.equal(state.running?.stage, 4)
  state = apply(state, { type: 'running-tick' })
  assert.equal(state.running, null)
  assert.equal(state.view, 'plan')
  const planWeek = getWeekView(state)!
  assert.equal(planWeek.week.status, 'draft')
  assert.equal(planWeek.week.planningMode, 'theme')
  assert.equal(planWeek.week.scheduleVersion, undefined)
  assert.equal(planWeek.items.length, 5)
  assert.equal(planWeek.contents.length, 0)
  assert.equal(planWeek.week.businessPurpose.includes('AI超级助理'), true)
  assert.ok(planWeek.items.some((item) => item.contentDirection === '场景 / 问题激活'))
  assert.ok(planWeek.items.some((item) => item.contentDirection === '产品 / 价值认知'))
  assert.equal(planWeek.items.every((item) => item.generationStatus === 'pending'), true)
  assert.equal(state.notice?.kind, 'preview')
  assert.match(state.notice!.text, /生成周排期/)
  assert.match(state.notice!.text, /仅用于界面演示/)
  assert.equal(state.planRevision, '')

  // 草稿确认后才变成已确认，并写入示例 scheduleVersion
  state = apply(state, { type: 'plan-confirm' })
  assert.equal(getWeekView(state)!.week.status, 'confirmed')
  assert.equal(getWeekView(state)!.week.scheduleVersion, '2026-12-14@preview-confirmed')
  assert.match(state.notice!.text, /确认并保存排期/)
  assert.match(state.notice!.text, /不会写入真实存储/)
  assert.equal(state.view, 'plan')

  // 已确认后再点确认不会改写时间/状态，只给提示
  const confirmedWeek = getWeekView(state)!.week
  state = apply(state, { type: 'plan-confirm' })
  assert.equal(getWeekView(state)!.week.updatedAt, confirmedWeek.updatedAt)
  assert.match(state.notice!.text, /已经是示例确认状态/)
})

test('U9 空周配置：空表单提交被拦截，填入示例后可生成并确认', () => {
  let state = apply(createInitialMomentsState(), { type: 'demo-empty-week' }, { type: 'open-config' })
  assert.equal(state.config.form.businessPurpose, '')
  assert.equal(state.config.form.productName, '')
  state = apply(state, { type: 'config-next' })
  assert.equal(state.config.step, 1)
  state = apply(state, { type: 'config-next' })
  assert.equal(state.config.step, 2)
  state = apply(state, { type: 'config-submit' })
  assert.equal(state.view, 'config')
  assert.equal(state.config.step, 2)
  assert.match(state.notice!.text, /请填写本周经营目的/)
  state = apply(state, { type: 'config-step', step: 0 }, { type: 'config-next' }, { type: 'config-patch', patch: { businessPurpose: '', coreTasks: '' } }, { type: 'config-next' })
  // step 2 空字段下 next 不再前进
  assert.equal(state.config.step, 2)
  state = apply(state, { type: 'config-fill-example' }, { type: 'config-submit' })
  assert.equal(state.view, 'running')
  state = apply(state, { type: 'running-complete' })
  assert.equal(state.view, 'plan')
  assert.equal(state.anchorWeekStart, '2026-12-28')
  const week = getWeekView(state)!
  assert.equal(week.items.length, 5)
  assert.equal(week.items[0]!.date, '2026-12-28')
  assert.equal(week.items[4]!.date, '2027-01-01')
  // 新周为空时不会干扰原来的历史/初始周
  assert.equal(getWeekView(state, '2026-12-14')!.week.status, 'confirmed')
})

/* -------------------------------------------------------------------------- */
/* 周排期编辑 / 重新生成 / 确认失败                                            */
/* -------------------------------------------------------------------------- */

test('U9 周排期：逐条编辑、方向示例建议、取消与保存、空选题校验', () => {
  let state = apply(createInitialMomentsState(), { type: 'open-plan' })
  assert.equal(state.view, 'plan')
  assert.equal(state.planEditing, null)
  const before = getWeekView(state)!.items.find((item) => item.id === 'msi-1215-1')!
  assert.equal(state.activeDate, '2026-12-15')

  state = apply(state, { type: 'plan-edit-start', itemId: 'msi-1215-1' })
  assert.deepEqual(state.planEditing, {
    itemId: 'msi-1215-1',
    contentDirection: before.contentDirection,
    topic: before.topic,
    captureSuggestion: before.captureSuggestion,
  })
  state = apply(state, {
    type: 'plan-edit-change',
    patch: { contentDirection: '用户互动', topic: '  改过的选题  ', captureSuggestion: '改过的捕捉建议' },
  })
  state = apply(state, { type: 'plan-edit-assist' })
  assert.ok(state.planEditing!.suggestion)
  assert.notEqual(state.planEditing!.suggestion, '用户互动')
  state = apply(state, { type: 'plan-edit-assist-apply' })
  assert.equal(state.planEditing!.contentDirection, '专业价值')
  assert.equal(state.planEditing!.suggestion, undefined)
  assert.match(state.notice!.text, /采用示例方向建议/)
  state = apply(state, { type: 'plan-edit-change', patch: { topic: '  改过的选题  ' } })
  state = apply(state, { type: 'plan-edit-save' })
  assert.equal(state.planEditing, null)
  const saved = getWeekView(state)!.items.find((item) => item.id === 'msi-1215-1')!
  assert.equal(saved.topic, '改过的选题')
  assert.equal(saved.captureSuggestion, '改过的捕捉建议')
  assert.equal(saved.contentDirection, '专业价值')
  assert.equal(saved.updatedAt, '2026-12-17T12:10:00.000Z')
  assert.match(state.notice!.text, /保存排期编辑/)
  assert.match(state.notice!.text, /刷新后恢复初始样例/)

  // 空选题不能保存；取消不改变数据
  state = apply(state, { type: 'plan-edit-start', itemId: 'msi-1215-2' }, { type: 'plan-edit-change', patch: { topic: '   ' } }, { type: 'plan-edit-save' })
  assert.equal(state.planEditing?.error, '选题不能为空。')
  assert.equal(
    getWeekView(state)!.items.find((item) => item.id === 'msi-1215-2')!.topic,
    '客户问：AI 写出来会不会不像我？',
  )
  state = apply(state, { type: 'plan-edit-cancel' })
  assert.equal(state.planEditing, null)

  // 切换日期/重新开始编辑会清掉临时编辑与建议
  state = apply(state, { type: 'plan-edit-start', itemId: 'msi-1214-1' }, { type: 'set-active-date', date: '2026-12-17' })
  assert.equal(state.planEditing, null)
  state = apply(state, { type: 'plan-edit-start', itemId: 'does-not-exist' })
  assert.equal(state.planEditing, null)
})

test('U9 周排期：修改意见示例、按意见重新生成、停止与失败示例', () => {
  let state = apply(createInitialMomentsState(), { type: 'open-plan' })
  // 空意见不能重新生成
  state = apply(state, { type: 'plan-revise' })
  assert.equal(state.view, 'plan')
  assert.equal(state.notice?.kind, 'error')
  assert.match(state.notice!.text, /请先写下想怎么修改/)

  state = apply(state, { type: 'plan-revision-assist' })
  assert.ok(state.planRevisionSuggestion)
  assert.ok(state.planRevisionSuggestion!.includes('第 2 天'))
  state = apply(state, { type: 'plan-revision-assist-apply' })
  assert.equal(state.planRevision, state.planRevisionSuggestion ?? state.planRevision)
  assert.match(state.notice!.text, /采用示例修改意见/)
  assert.ok(state.planRevision.includes('客户问答记录'))
  const revisionText = state.planRevision

  state = apply(state, { type: 'plan-revise' })
  assert.equal(state.view, 'running')
  assert.equal(state.running?.kind, 'plan')
  assert.equal(state.running?.revise, true)
  assert.equal(state.running?.revisionInstruction, revisionText)
  assert.equal(state.planRevision, '')
  assert.equal(state.planRevisionSuggestion, null)
  state = apply(state, { type: 'running-complete' })
  assert.equal(state.view, 'plan')
  const revised = getWeekView(state)!
  assert.equal(revised.week.status, 'draft')
  assert.equal(revised.items.length, 5)
  assert.equal(revised.contents.length, 0)
  assert.equal(revised.items[0]!.topic, '周一不急着立目标，先把这周的素材收进一个资料夹')
  assert.equal(revised.items[4]!.topic, '把这一周的忙乱折好，放进周五的便签里')
  assert.match(state.notice!.text, /按意见重新生成排期/)
  assert.match(state.notice!.text, /预置示例/)

  // 运行中停止：回到总览，不产生排期改动
  const beforeStop = JSON.stringify(createInitialMomentsState().weeks)
  let stopped = apply(createInitialMomentsState(), { type: 'open-plan' }, { type: 'plan-revision-change', value: '换一种说法' }, { type: 'plan-revise' })
  assert.equal(stopped.view, 'running')
  stopped = apply(stopped, { type: 'running-cancel' })
  assert.equal(stopped.view, 'overview')
  assert.equal(stopped.running, null)
  assert.equal(JSON.stringify(stopped.weeks), beforeStop)
  assert.match(stopped.notice!.text, /停止示例生成/)
  assert.match(stopped.notice!.text, /未调用或中断任何真实模型/)

  // 返回总览同样中止示例运行
  state = apply(createInitialMomentsState(), { type: 'plan-revision-change', value: '换个角度' }, { type: 'open-config' }, { type: 'config-fill-example' }, { type: 'config-submit' }, { type: 'running-back' })
  assert.equal(state.view, 'overview')
  assert.equal(state.running, null)

  // 失败示例与重试
  state = apply(createInitialMomentsState(), { type: 'demo-running-error' })
  assert.equal(state.view, 'running')
  assert.match(state.running!.error, /排期结构校验未通过/)
  state = apply(state, { type: 'running-tick' })
  assert.equal(state.running!.stage, 2)
  state = apply(state, { type: 'running-retry' })
  assert.equal(state.running!.error, '')
  assert.equal(state.running!.stage, 0)
  assert.match(state.notice!.text, /重试示例运行/)
  state = apply(state, { type: 'running-cancel' })
  assert.equal(state.view, 'overview')
})

test('U9 周排期：空排期确认给出 INVALID_INPUT 反馈，返回总览可继续操作', () => {
  const base = createInitialMomentsState()
  const entry = base.weeks['2026-12-14']!
  const emptyDraft: MomentsRefState = {
    ...base,
    view: 'plan',
    activeDate: '2026-12-15',
    weeks: {
      ...base.weeks,
      '2026-12-14': {
        week: { ...entry.week, status: 'draft', scheduleVersion: undefined },
        items: [],
        contents: [],
      },
    },
  }
  let state = apply(emptyDraft, { type: 'plan-confirm' })
  assert.equal(state.view, 'feedback')
  assert.equal(state.feedback?.code, 'INVALID_INPUT')
  assert.equal(state.feedback?.backTo, 'overview')
  assert.match(state.feedback!.message, /还没有排期内容/)
  assert.deepEqual(state.feedback!.details, ['排期条目为空'])
  state = apply(state, { type: 'feedback-back' })
  assert.equal(state.view, 'overview')
  assert.equal(state.feedback, null)
})

/* -------------------------------------------------------------------------- */
/* 今日素材 / 今日内容 / 三版详情抽屉 / 改写                                    */
/* -------------------------------------------------------------------------- */

test('U9 今日素材：填写、填入示例、跳过确认弹层与生成今日文案（三版）', () => {
  let state = apply(createInitialMomentsState(), { type: 'open-overview' }, { type: 'open-day', date: '2026-12-17' })
  assert.equal(state.view, 'material')
  assert.equal(state.activeDate, '2026-12-17')
  const item = itemsForDate(getWeekView(state), '2026-12-17')[0]!
  assert.equal(item.topic, '收工前十分钟，把今天的改稿原因记在便签里。')

  state = apply(state, { type: 'material-open-skip' })
  assert.equal(state.material.skipConfirmOpen, true)
  state = apply(state, { type: 'material-close-skip' })
  assert.equal(state.material.skipConfirmOpen, false)

  state = apply(state, { type: 'material-fill-sample' })
  assert.ok(state.material.values[item.id]!.includes(item.topic))
  assert.match(state.notice!.text, /填入示例素材/)
  state = apply(state, { type: 'material-change', itemId: item.id, value: '今天的真实现场：收工前把便签一张张收进抽屉。' })
  assert.equal(state.material.values[item.id], '今天的真实现场：收工前把便签一张张收进抽屉。')

  state = apply(state, { type: 'run-copy' })
  assert.equal(state.view, 'running')
  assert.equal(state.running?.kind, 'copy')
  assert.equal(state.running?.targetDate, '2026-12-17')
  assert.equal(state.material.skipConfirmOpen, false)
  state = apply(state, { type: 'running-complete' })
  assert.equal(state.view, 'day-content')
  assert.equal(state.activeDate, '2026-12-17')
  const dayContents = contentsForDate(getWeekView(state), '2026-12-17')
  assert.equal(dayContents.length, 1)
  assert.equal(dayContents[0]!.versions.length, 3)
  assert.equal(dayContents[0]!.currentVersion, 0)
  assert.equal(dayContents[0]!.usedMock, true)
  assert.ok(dayContents[0]!.versions[0]!.includes(item.topic))
  assert.equal(itemsForDate(getWeekView(state), '2026-12-17')[0]!.generationStatus, 'ready')
  assert.equal(resolveDayStatus(itemsForDate(getWeekView(state), '2026-12-17'), dayContents), 'ready')
  assert.match(state.notice!.text, /生成今日文案/)
  assert.match(state.notice!.text, /三个版本/)

  // 跳过确认继续生成同样走示例流程
  let skipped = apply(createInitialMomentsState(), { type: 'open-day', date: '2026-12-14' }, { type: 'material-open-skip' }, { type: 'material-confirm-skip' })
  assert.equal(skipped.view, 'running')
  assert.equal(skipped.running?.kind, 'copy')
  skipped = apply(skipped, { type: 'running-complete' })
  assert.equal(skipped.view, 'day-content')
  assert.equal(contentsForDate(getWeekView(skipped), '2026-12-14').length, 2)
  assert.ok(skipped.weeks['2026-12-14']!.items.every((row) => row.date !== '2026-12-14' || row.generationStatus === 'ready'))
})

test('U9 生成今日文案的校验：缺人设、未确认排期分别进入对应反馈并可返回', () => {
  // 缺人设
  let state = apply(createInitialMomentsState(), { type: 'select-persona', id: null }, { type: 'open-overview' }, { type: 'open-day', date: '2026-12-17' })
  state = apply(state, { type: 'run-copy' })
  assert.equal(state.view, 'feedback')
  assert.equal(state.feedback?.code, 'USER_PROFILE_REQUIRED')
  assert.equal(state.feedback?.backTo, 'material')
  assert.match(state.feedback!.message, /还没有选择人设卡/)
  state = apply(state, { type: 'feedback-back' })
  assert.equal(state.view, 'material')
  assert.equal(state.feedback, null)
  state = apply(state, { type: 'run-copy' }, { type: 'feedback-profile' })
  assert.equal(state.personaId, 'persona-owner')
  assert.equal(state.view, 'material')
  assert.equal(state.feedback, null)
  assert.match(state.notice!.text, /选择示例人设/)

  // 周排期草稿未确认
  const base = createInitialMomentsState()
  const entry = base.weeks['2026-12-14']!
  const draftState: MomentsRefState = {
    ...base,
    view: 'material',
    activeDate: '2026-12-17',
    weeks: {
      ...base.weeks,
      '2026-12-14': { ...entry, week: { ...entry.week, status: 'draft', scheduleVersion: undefined } },
    },
  }
  let draft = apply(draftState, { type: 'run-copy' })
  assert.equal(draft.view, 'feedback')
  assert.equal(draft.feedback?.code, 'INVALID_INPUT')
  assert.equal(draft.feedback?.backTo, 'material')
  assert.match(draft.feedback!.message, /需要先确认周排期/)
  draft = apply(draft, { type: 'feedback-back' })
  assert.equal(draft.view, 'material')
  // 空日期无排期不进入运行态
  let emptyDay = apply(createInitialMomentsState(), { type: 'set-active-date', date: '2026-12-19' }, { type: 'open-day', date: '2026-12-19' })
  emptyDay = apply(emptyDay, { type: 'run-copy' })
  assert.equal(emptyDay.view, 'material')
  assert.equal(emptyDay.notice?.kind, 'error')
  assert.match(emptyDay.notice!.text, /还没有排期条目/)
})

test('U9 今日内容：空态、正文采用当前版本、人工编辑替换与复制提示不触碰剪贴板', () => {
  let state = createInitialMomentsState()
  const week = getWeekView(state)!
  const contents = contentsForDate(week, '2026-12-15')
  assert.equal(contents.length, 2)
  assert.equal(clampVersionIndex(4), 2)
  assert.equal(clampVersionIndex(-1), 0)
  assert.equal(clampVersionIndex(Number.NaN), 0)
  assert.equal(getVersionMeta(contents[0]!, 1)!.angleTitle, '实操记录版')
  assert.equal(getVersionMeta(contents[0]!, 2)!.naturalBridge, '有人问细节时，再私聊介绍交付方式。')
  assert.equal(resolveContentBody(contents[0]!), contents[0]!.versions[1])
  assert.equal(resolveContentBody(contents[1]!), contents[1]!.editedText)
  assert.ok(resolveContentBody(contents[1]!).startsWith('（手动编辑示例）'))
  assert.equal(resolveDisplayBody(contents[1]!, 1), contents[1]!.versions[1])
  assert.equal(resolveDisplayBody(contents[1]!, 0), contents[1]!.editedText)

  state = apply(state, { type: 'open-overview' }, { type: 'open-day', date: '2026-12-15' })
  assert.equal(state.view, 'day-content')
  state = apply(state, { type: 'preview-copy', label: '复制正文', target: contents[0]!.topic })
  assert.equal(state.notice?.kind, 'preview')
  assert.match(state.notice!.text, /复制正文/)
  assert.match(state.notice!.text, /未写入系统剪贴板/)

  // 空内容日：手动构造一个有排期但无内容的日期
  state = apply(createInitialMomentsState(), { type: 'set-active-date', date: '2026-12-18' }, { type: 'regenerate-day', date: '2026-12-18' })
  assert.equal(state.view, 'material')
  // 无排期日进入内容视图（通过状态注入）应展示空态，由 SSR 覆盖
})

test('U9 内容详情抽屉：版本切换、编辑保存/清除人工编辑、采用版本、提示不写剪贴板', () => {
  let state = apply(createInitialMomentsState(), { type: 'open-drawer', contentId: 'mct-1215-1' })
  assert.equal(state.drawer.contentId, 'mct-1215-1')
  assert.equal(state.drawer.viewing, 1)
  assert.equal(state.drawer.editing, false)
  assert.equal(currentDrawerContent(state)!.id, 'mct-1215-1')
  state = apply(state, { type: 'drawer-view-version', version: 0 })
  assert.equal(state.drawer.viewing, 0)
  state = apply(state, { type: 'drawer-edit-start' })
  assert.equal(state.drawer.editing, true)
  assert.equal(state.drawer.draftText, getWeekView(state)!.contents[0]!.versions[0])
  state = apply(state, { type: 'drawer-edit-cancel' })
  assert.equal(state.drawer.editing, false)
  state = apply(state, { type: 'drawer-view-version', version: 1 }, { type: 'drawer-edit-start' }, { type: 'drawer-edit-change', value: '这是我在当前页面手动改写的一段正文。' }, { type: 'drawer-edit-save' })
  assert.equal(state.drawer.editing, false)
  let content = currentDrawerContent(state)!
  assert.equal(content.manuallyEdited, true)
  assert.equal(content.editedText, '这是我在当前页面手动改写的一段正文。')
  assert.equal(resolveContentBody(content), '这是我在当前页面手动改写的一段正文。')
  assert.match(state.notice!.text, /保存编辑正文/)
  assert.match(state.notice!.text, /人工编辑文本/)

  // 采用版本：切到未采用版本并采用
  state = apply(state, { type: 'drawer-view-version', version: 2 }, { type: 'drawer-adopt' })
  content = currentDrawerContent(state)!
  assert.equal(content.currentVersion, 2)
  assert.match(state.notice!.text, /采用示例版本/)
  assert.match(state.notice!.text, /版本三/)
  assert.equal(state.drawer.viewing, 2)

  // 复制正文：只弹预览提示
  state = apply(state, { type: 'preview-copy', label: '复制正文', target: `版本三` })
  assert.match(state.notice!.text, /未写入系统剪贴板/)
  state = apply(state, { type: 'close-drawer' })
  assert.equal(state.drawer.contentId, null)
  assert.equal(currentDrawerContent(state), null)
  state = apply(state, { type: 'close-drawer' })
  assert.equal(state.drawer.contentId, null)
})

test('U9 人工编辑清空回到示例原稿；空白稿不产生人工编辑标记', () => {
  let state = apply(createInitialMomentsState(), { type: 'open-drawer', contentId: 'mct-1215-2' })
  assert.equal(state.drawer.viewing, 0)
  assert.equal(resolveDisplayBody(currentDrawerContent(state)!, 0), state.weeks['2026-12-14']!.contents[1]!.editedText)
  state = apply(state, { type: 'drawer-edit-start' })
  assert.ok(state.drawer.draftText.startsWith('（手动编辑示例）'))
  state = apply(state, { type: 'drawer-edit-change', value: '   ' }, { type: 'drawer-edit-save' })
  let content = currentDrawerContent(state)!
  assert.equal(content.manuallyEdited, false)
  assert.equal(content.editedText, undefined)
  assert.equal(resolveContentBody(content), content.versions[0])
  assert.match(state.notice!.text, /已清除人工编辑文本/)

  state = apply(state, { type: 'drawer-edit-start' }, { type: 'drawer-edit-change', value: '   ' }, { type: 'drawer-edit-save' })
  content = currentDrawerContent(state)!
  assert.equal(content.manuallyEdited, false)
  assert.equal(state.drawer.editing, false)
})

test('U9 内容详情：优化指令为空被拦截；改写运行时保留采用版本并替换三版；缺人设进入反馈后可回到抽屉', () => {
  let state = apply(createInitialMomentsState(), { type: 'open-drawer', contentId: 'mct-1215-1' })
  state = apply(state, { type: 'drawer-rewrite' })
  assert.equal(state.drawer.error, '请先填写优化指令，再重新生成三个版本。')
  assert.equal(state.view, 'quick')
  state = apply(state, { type: 'drawer-instruction-change', value: '更口语化一点，保留三个版本不同切口' })
  assert.equal(state.drawer.error, undefined)
  state = apply(state, { type: 'drawer-rewrite' })
  assert.equal(state.view, 'running')
  assert.equal(state.running?.kind, 'rewrite')
  assert.equal(state.running?.targetContentId, 'mct-1215-1')
  assert.equal(state.running?.instruction, '更口语化一点，保留三个版本不同切口')
  assert.equal(state.drawer.contentId, null)
  state = apply(state, { type: 'running-complete' })
  assert.equal(state.view, 'day-content')
  assert.equal(state.activeDate, '2026-12-15')
  const content = getWeekView(state)!.contents.find((row) => row.id === 'mct-1215-1')!
  assert.equal(content.currentVersion, 1)
  assert.equal(content.versions.length, 3)
  assert.equal(content.manuallyEdited, false)
  assert.equal(content.editedText, undefined)
  assert.ok(content.versions[0]!.includes('更口语化一点'))
  assert.equal(content.versionMeta[0]!.angleTitle, '更口语版')
  assert.match(state.notice!.text, /重新生成三个版本/)
  assert.match(state.notice!.text, /示例改写结果/)

  // 缺人设：进入反馈，去选择示例人设后重新打开原抽屉
  let noPersona = apply(createInitialMomentsState(), { type: 'select-persona', id: null }, { type: 'open-drawer', contentId: 'mct-1215-1' }, { type: 'drawer-instruction-change', value: '再短一点' }, { type: 'drawer-rewrite' })
  assert.equal(noPersona.view, 'feedback')
  assert.equal(noPersona.feedback?.code, 'USER_PROFILE_REQUIRED')
  assert.equal(noPersona.feedback?.backTo, 'drawer')
  assert.equal(noPersona.feedback?.returnContentId, 'mct-1215-1')
  noPersona = apply(noPersona, { type: 'feedback-back' })
  assert.equal(noPersona.view, 'day-content')
  assert.equal(noPersona.feedback, null)
  assert.equal(noPersona.drawer.contentId, 'mct-1215-1')
  assert.equal(noPersona.drawer.viewing, 1)
  noPersona = apply(noPersona, { type: 'close-drawer' }, { type: 'drawer-rewrite' })
  assert.equal(noPersona.view, 'day-content')
  noPersona = apply(createInitialMomentsState(), { type: 'select-persona', id: null }, { type: 'open-drawer', contentId: 'mct-1215-1' }, { type: 'drawer-instruction-change', value: '再短一点' }, { type: 'drawer-rewrite' }, { type: 'feedback-profile' })
  assert.equal(noPersona.personaId, 'persona-owner')
  assert.equal(noPersona.view, 'day-content')
  assert.equal(noPersona.drawer.contentId, 'mct-1215-1')
  assert.match(noPersona.notice!.text, /选择示例人设/)
})

/* -------------------------------------------------------------------------- */
/* 导出预览 / 反馈 / 操作历史                                                  */
/* -------------------------------------------------------------------------- */

test('U9 导出弹层：日期校验、空范围、草稿占位、示例 Markdown 预览与关闭', () => {
  let state = apply(createInitialMomentsState(), { type: 'open-export' })
  assert.equal(state.export.open, true)
  assert.equal(state.export.start, '2026-12-14')
  assert.equal(state.export.end, '2026-12-20')
  assert.equal(state.export.preview, null)
  state = apply(state, { type: 'export-markdown' })
  assert.ok(state.export.preview)
  const preview = state.export.preview!
  assert.ok(preview.startsWith('# 朋友圈运营导出预览（示例）'))
  assert.ok(preview.includes('> 2026-12-14 至 2026-12-20'))
  assert.ok(preview.includes('不会下载或写入磁盘'))
  assert.ok(preview.includes('## 2026-12-15'))
  assert.ok(preview.includes('### 01 · AI 写出来不像我？先看资料准备了三件事'))
  assert.ok(preview.includes('版本二 · 实操记录版'))
  assert.ok(preview.includes('（手动编辑示例）'))
  assert.ok(preview.includes('> 该条尚未生成文案（示例占位）。'))
  assert.match(state.notice!.text, /导出 Markdown/)
  assert.match(state.notice!.text, /仅在弹层内预览/)
  assert.match(state.notice!.text, /不会下载或写出任何文件/)

  state = apply(state, { type: 'export-start', value: '2026-12-21' })
  assert.equal(state.export.preview, null)
  state = apply(state, { type: 'export-markdown' })
  assert.equal(state.export.error, '开始日期不能晚于结束日期。')
  assert.equal(state.export.preview, null)
  state = apply(state, { type: 'export-start', value: '2027-02-01' }, { type: 'export-end', value: '2027-02-03' }, { type: 'export-markdown' })
  assert.equal(state.export.error, '所选日期范围内没有排期内容可导出。')
  state = apply(state, { type: 'export-start', value: '2026-12-21' }, { type: 'export-end', value: '2026-12-24' }, { type: 'export-markdown' })
  const draftPreview = state.export.preview!
  assert.ok(draftPreview.includes('2026-12-22'))
  assert.ok(draftPreview.includes('该条尚未生成文案（示例占位）'))
  assert.ok(draftPreview.includes('年底了，先把明年的内容素材整理一遍'))
  state = apply(state, { type: 'preview-copy', label: '复制导出预览', target: '2026-12-21 至 2026-12-24' })
  assert.match(state.notice!.text, /未写入系统剪贴板/)
  state = apply(state, { type: 'close-export' })
  assert.equal(state.export.open, false)
  assert.equal(state.export.preview, null)
  assert.equal(state.export.error, '')

  // 纯函数直接校验
  assert.equal(buildExportPreview(createInitialMomentsState(), '', '2026-12-20').ok, false)
  assert.equal(buildExportPreview(createInitialMomentsState(), '2026-12-14', '2026-12-20').count, 7)
})

test('U9 反馈页示例文案与恢复动作：QC_FAILED / INVALID_INPUT / USER_PROFILE_REQUIRED', () => {
  let state = apply(createInitialMomentsState(), { type: 'demo-feedback', code: 'QC_FAILED' })
  assert.equal(state.view, 'feedback')
  assert.equal(state.feedback?.code, 'QC_FAILED')
  assert.equal(state.feedback?.backTo, 'config')
  assert.equal(state.feedback?.details?.length, 2)
  assert.match(state.feedback!.message, /质量检查/)
  state = apply(state, { type: 'feedback-retry' })
  assert.equal(state.view, 'config')
  assert.equal(state.feedback, null)
  state = apply(state, { type: 'feedback-back' })
  assert.equal(state.view, 'config')

  state = apply(createInitialMomentsState(), { type: 'demo-feedback', code: 'INVALID_INPUT' })
  assert.equal(state.feedback?.backTo, 'config')
  assert.equal(state.feedback?.details?.length, 3)
  assert.match(state.feedback!.message, /示例输入不完整/)
  state = apply(state, { type: 'feedback-back' })
  assert.equal(state.view, 'config')

  state = apply(createInitialMomentsState(), { type: 'demo-feedback', code: 'ERROR' })
  assert.equal(state.feedback?.backTo, 'overview')
  state = apply(state, { type: 'feedback-back' })
  assert.equal(state.view, 'overview')

  // 反馈页面上没有反馈状态时返回/重试/去人设均为空操作
  const idle = createInitialMomentsState()
  assert.equal(apply(idle, { type: 'feedback-back' }), idle)
  assert.equal(apply(idle, { type: 'feedback-retry' }), idle)
  assert.equal(apply(idle, { type: 'feedback-profile' }), idle)
})

test('U9 演示切换与未知动作安全：预览状态条入口、关闭提示、空操作不改变对象', () => {
  let state = createInitialMomentsState()
  state = apply(state, { type: 'open-overview' }, { type: 'open-quick' })
  assert.equal(state.view, 'quick')
  state = apply(state, { type: 'open-plan' })
  assert.equal(state.view, 'plan')
  state = apply(state, { type: 'open-quick' })
  assert.equal(state.view, 'quick')
  // 在快捷创作里翻周/选日不会影响快捷视图
  const quickState = apply(state, { type: 'shift-week', delta: 1 })
  assert.equal(quickState.view, 'quick')
  assert.equal(quickState.anchorWeekStart, state.anchorWeekStart)
  const unchanged = momentsReferenceReducer(state, { type: 'unknown-action' } as unknown as MomentsAction)
  assert.equal(unchanged, state)
  // 切换周时同步清空抽屉/排期编辑
  state = apply(createInitialMomentsState(), { type: 'open-plan' }, { type: 'plan-edit-start', itemId: 'msi-1215-1' }, { type: 'shift-week', delta: 1 })
  assert.equal(state.planEditing, null)
  assert.equal(state.drawer.contentId, null)
  assert.equal(state.activeDate, '2026-12-21')
})

/* -------------------------------------------------------------------------- */
/* SSR：默认导出在 Node 端无 DOM 也能渲染各主要状态                              */
/* -------------------------------------------------------------------------- */

let bundlePromise: Promise<Record<string, any>> | null = null

async function loadBundle(): Promise<Record<string, any>> {
  if (!bundlePromise) {
    bundlePromise = (async () => {
      const entry = [
        "import { createElement } from 'react'",
        "import { renderToStaticMarkup } from 'react-dom/server'",
        "import MomentsReferencePage from './src/features/moments/ui-reference/MomentsReferencePage.tsx'",
        'export { createElement, renderToStaticMarkup, MomentsReferencePage }',
      ].join('\n')
      const require = createRequire(join(ROOT, 'package.json'))
      const { build } = require('esbuild') as typeof import('esbuild')
      const result = await build({
        stdin: {
          contents: entry,
          resolveDir: ROOT,
          loader: 'tsx',
          sourcefile: 'moments-reference-render-entry.tsx',
        },
        bundle: true,
        format: 'cjs',
        platform: 'node',
        target: 'node22',
        jsx: 'automatic',
        write: false,
        outfile: 'moments-reference-render.cjs',
        loader: { '.css': 'empty' },
        define: { 'process.env.NODE_ENV': '"production"' },
        logLevel: 'silent',
      })
      const outfile = join(tmpdir(), `dsh-moments-reference-${process.pid}-${Date.now()}.cjs`)
      writeFileSync(outfile, result.outputFiles[0]!.text, 'utf8')
      try {
        return createRequire(import.meta.url)(outfile)
      } finally {
        try {
          unlinkSync(outfile)
        } catch {
          /* 临时文件清理失败不影响断言 */
        }
      }
    })()
  }
  return bundlePromise
}

async function render(state?: MomentsRefState, extraProps: Record<string, unknown> = {}): Promise<string> {
  const mod = await loadBundle()
  const props: Record<string, unknown> = { ...extraProps }
  if (state) props.initialState = state
  return mod.renderToStaticMarkup(mod.createElement(mod.MomentsReferencePage, props)) as string
}

function assertIncludes(haystack: string, needles: readonly string[], label = 'html'): void {
  for (const needle of needles) {
    assert.ok(haystack.includes(needle), `${label} 应包含「${needle}」`)
  }
}

test('U9 SSR 默认快捷创作：页头、人设/导出、预览状态条、输入区、六类内容类型与作品记录', async () => {
  const html = await render()
  assertIncludes(html, [
    'class="moments-ref"',
    'data-page="moments"',
    'data-view="quick"',
    '朋友圈运营',
    'UI 预览',
    '产品记忆',
    '四海（示例人设）',
    '人设',
    '导出',
    '预览状态切换（示例）',
    '快捷创作',
    '周总览',
    '加载中',
    '加载失败',
    '空周',
    '周排期',
    '生成失败',
    '缺人设',
    '执行失败',
    '今天想说什么？写下一个想法、当天素材或一句金句，都可以直接生成朋友圈。',
    '内容类型',
    '不指定',
    '干货分享型',
    '观点态度型',
    '案例见证型',
    '产品种草型',
    '生活日常型',
    '活动促销型',
    '没有想法？让 AI 帮我选',
    '生成朋友圈文案',
    '高级设置（原朋友圈流程）',
    '最近的作品记录（示例）（2）',
    '写朋友圈之前，先把今天的素材交给助理。',
    '客户问：AI 写出来会不会不像我？',
    '不调用模型、不上传、不持久保存、不生成真实文件',
    '本页为朋友圈运营独立 UI 参考',
  ])
  assert.equal(html.includes('mr-drawer'), false)
  assert.equal(html.includes('class="mr-dialog'), false)
  assert.equal(html.includes('mr-month-cal'), false)
})

test('U9 SSR 快捷创作：生成中、三版示例结果、素材面板、语音面板、链接行与错误提示', async () => {
  const generating = apply(
    createInitialMomentsState(),
    { type: 'quick-pick-idea' },
    { type: 'quick-generate' },
  )
  assertIncludes(await render(generating), [
    '示例整理中…',
    '正在整理示例文案…',
    '不会发送任何请求',
    'disabled=""',
  ])

  const withResult = apply(
    createInitialMomentsState(),
    { type: 'quick-pick-idea' },
    { type: 'quick-add-material', materialId: 'note-label' },
    { type: 'quick-category', categoryId: 'product' },
    { type: 'quick-generate' },
    { type: 'quick-generated' },
  )
  const html = await render(withResult)
  assertIncludes(html, [
    'AI超级助理 · 朋友圈文案 · 产品种草型',
    '示例结果 · 由本地预置样例整理，未调用模型 · 发布前请核对事实',
    '存为示例作品',
    '版本 1 · 场景代入版',
    '版本 2 · 一个卖点版',
    '版本 3 · 适合谁版',
    '已结合（示例）',
    '查看本次示例使用的创作资料',
    '【创作场景】朋友圈 · 快捷创作',
    '产品资料要点.md',
    '配图建议：',
  ])
  assert.equal((html.match(/class="mr-variant"/g) ?? []).length, 3)
  assert.ok(html.includes('UI 预览'))
  assert.ok(html.includes('仅用于界面演示'))

  const uploadOpen = apply(createInitialMomentsState(), { type: 'quick-toggle-tool', tool: 'upload' })
  assertIncludes(await render(uploadOpen), [
    '选择示例素材文本',
    '不会打开文件选择器或读取本机文件',
    '客户沟通记录.txt',
    '产品资料要点.md',
    '内容创作复盘.txt',
    '加入素材',
  ])
  const voiceOpen = apply(createInitialMomentsState(), { type: 'quick-toggle-tool', tool: 'voice' })
  assertIncludes(await render(voiceOpen), [
    '语音输入（示例）',
    '浏览器不会请求麦克风权限',
    QUICK_VOICE_SAMPLE,
    '使用示例转写',
  ])
  const linkOpen = apply(createInitialMomentsState(), { type: 'quick-toggle-link' }, { type: 'quick-link-change', value: 'https://example.com/a' })
  assertIncludes(await render(linkOpen), [
    '添加示例链接',
    '仅保存链接占位，不会访问该地址。',
    'value="https://example.com/a"',
  ])
  const withError = apply(createInitialMomentsState(), { type: 'quick-generate' })
  const errorHtml = await render(withError)
  assertIncludes(errorHtml, ['role="alert"', '先写下今天想说的内容，或添加一条示例素材后再生成。'])
  assert.equal(errorHtml.includes('mr-result'), false)
})

test('U9 SSR 快捷创作：所加载的示例文本按纯文本转义，不执行 HTML/脚本', async () => {
  const html = await render(
    apply(
      createInitialMomentsState(),
      { type: 'quick-input', value: '<script>alert("x")</script> 今天试了新饮料' },
      { type: 'quick-generate' },
      { type: 'quick-generated' },
    ),
  )
  assert.ok(html.includes('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; 今天试了新饮料'))
  assert.equal(html.includes('<script>alert("x")</script>'), false)
  assert.equal(html.includes('<img src=x onerror='), false)
})

test('U9 SSR 周总览：进度环、周切换、7 天轨道、当天排期、状态徽标与空态/骨架/加载失败', async () => {
  const overview = apply(createInitialMomentsState(), { type: 'open-overview' })
  const html = await render(overview)
  assertIncludes(html, [
    'data-current-view="overview"',
    '本周出稿进度：1/5',
    '已确认',
    '12月14日 - 12月20日',
    '<span class="mr-rail__weekday">一</span>',
    '<span class="mr-rail__weekday">二</span>',
    '<span class="mr-rail__weekday">三</span>',
    '<span class="mr-rail__weekday">四</span>',
    '<span class="mr-rail__weekday">五</span>',
    '<span class="mr-rail__weekday">六</span>',
    '<span class="mr-rail__weekday">日</span>',
    '12-14',
    '12-15',
    '12-18',
    '周二 12-15',
    '当天目标：围绕内容方向完成朋友圈发布，并保留可核对的真实素材。',
    '已出稿',
    'AI 写出来不像我？先看资料准备了三件事',
    '客户问：AI 写出来会不会不像我？',
    '发布顺序 01',
    '发布顺序 02',
    '专业价值',
    '业务证明',
    '建议优先捕捉：本地资料库界面局部（示例图）。',
    '查看今日内容',
    '重新规划本周',
    '查看周计划',
    '打开月历，当前周 12月14日 - 12月20日',
  ])
  assert.ok(html.includes('aria-label="本周出稿进度：1/5"'))
  assert.equal(html.includes('mr-drawer'), false)

  // 生成失败日、生成中日与空日的焦点操作
  const failedFocus = apply(overview, { type: 'set-active-date', date: '2026-12-16' })
  const failedHtml = await render(failedFocus)
  assertIncludes(failedHtml, ['周三 12-16', '生成失败', '本次未返回完整结果', '重新生成'])
  const generatingFocus = apply(overview, { type: 'set-active-date', date: '2026-12-18' })
  assertIncludes(await render(generatingFocus), ['周五 12-18', '生成中', 'disabled=""'])
  const plannedFocus = apply(overview, { type: 'set-active-date', date: '2026-12-17' })
  assertIncludes(await render(plannedFocus), ['周四 12-17', '待生成', '生成今日文案'])

  // 空日（本周存在但当天无排期）
  const emptyDayFocus = apply(overview, { type: 'set-active-date', date: '2026-12-19' })
  assertIncludes(await render(emptyDayFocus), ['周六 12-19', '这一天还没有排期内容', '查看周计划'])

  // 空周（完全没有周记录）
  const emptyWeek = await render(apply(createInitialMomentsState(), { type: 'demo-empty-week' }))
  assertIncludes(emptyWeek, ['2026年12月28日 - 2027年1月3日', '这一周还没有排期', '先确认本周经营目的与发布节奏', '生成本周排期'])

  // 加载骨架
  const loadingHtml = await render(apply(createInitialMomentsState(), { type: 'demo-loading' }))
  assertIncludes(loadingHtml, ['aria-busy="true"', 'mr-skeleton', '正在加载本周排期示例…（不读取真实数据）', 'aria-label="正在加载本周排期（示例）"'])
  assert.equal(loadingHtml.includes('AI 写出来不像我'), false)

  // 加载失败
  const loadErrorHtml = await render(apply(createInitialMomentsState(), { type: 'demo-load-error' }))
  assertIncludes(loadErrorHtml, [
    '本周排期加载失败（示例）',
    'role="alert"',
    '重试加载',
    '查看示例数据',
  ])
})

test('U9 SSR 周配置向导：三步、模式卡片、发布节奏、目标表单与 AI 示例建议、错误提示', async () => {
  const base = apply(createInitialMomentsState(), { type: 'open-config' })
  const html = await render(base)
  assertIncludes(html, [
    'data-current-view="config"',
    '配置本周朋友圈排期（12月14日 - 12月20日）',
    '规划模式',
    '发布节奏',
    '经营目标',
    '主题推广周',
    '日常经营周',
    '主推产品（可选）',
    '主推活动（可选）',
    'value="AI超级助理"',
    'value="内容创作启动周（示例活动）"',
    '下一步',
    '填入示例配置',
    '返回总览',
    'UI 预览',
  ])
  assert.equal(html.includes('本周经营目的'), false)

  const step1 = await render(apply(base, { type: 'config-next' }))
  assertIncludes(step1, ['均匀发布', '按天设置', '每周发布条数', 'id="mr-per-week"', '上一步', '下一步'])

  const dayModeStep = await render(apply(base, { type: 'config-next' }, { type: 'config-patch', patch: { splitByDay: true } }))
  assertIncludes(dayModeStep, ['周五发布条数', '周日发布条数', '均匀发布'])
  assert.ok(dayModeStep.includes('aria-label="周一发布条数"'))

  const step2 = await render(apply(base, { type: 'config-fill-example' }))
  assertIncludes(step2, [
    '本周经营目的',
    '本周核心任务',
    'AI 润色（示例）',
    '预置示例：',
    '生成一周排期',
    '把本周主题产品和真实场景绑在一起，降低硬广感。',
  ])

  const assist = await render(apply(base, { type: 'config-fill-example' }, { type: 'config-assist', field: 'businessPurpose' }))
  assertIncludes(assist, ['示例建议（未调用模型）', '采用建议', '关闭', 'AI超级助理'])

  // 空目标提交后的错误提示与错误通知
  const invalid = apply(base, { type: 'config-step', step: 2 }, { type: 'config-patch', patch: { businessPurpose: '', coreTasks: '' } }, { type: 'config-submit' })
  const invalidHtml = await render(invalid)
  assertIncludes(invalidHtml, [
    'role="alert"',
    '请填写本周经营目的。',
    'class="mr-notice mr-notice--error"',
    '无法继续',
  ])

  // 按天设置超限：服务端渲染打印触达后的表单错误
  const invalidDay = apply(base, { type: 'config-next' }, { type: 'config-patch', patch: { splitByDay: true, perDay: [1, 1] } }, { type: 'config-next' })
  assertIncludes(await render(invalidDay), ['按天设置时，每天发布条数需为 1–4 的整数。'])
})

test('U9 SSR 周排期：摘要、日期轨道、当日排期、编辑表单、示例建议、修改意见与确认按钮状态', async () => {
  const confirmed = apply(createInitialMomentsState(), { type: 'open-plan' })
  const html = await render(confirmed)
  assertIncludes(html, [
    'data-current-view="plan"',
    '本周朋友圈排期',
    '日常经营周',
    '已确认',
    '排期版本：2026-12-14@preview-confirmed',
    '让熟人先看到用 AI超级助理 做内容创作的真实过程，再自然进入私聊询问。',
    '产品：AI超级助理',
    '活动：内容创作启动周（示例活动）',
    '每周 7 条',
    'AI 排期结果（示例）',
    '周二',
    '12-15',
    '编辑 01',
    '编辑 02',
    'AI 写出来不像我？先看资料准备了三件事',
    '建议优先捕捉：本地资料库界面局部（示例图）。',
    '生成今日文案',
    '不满意这份排期？直接说要怎么改',
    'AI 优化修改意见（示例）',
    '周排期已确认',
    'disabled=""',
  ])
  assert.ok((html.match(/class="mr-rail__node/g) ?? []).length >= 7)

  const editing = apply(confirmed, { type: 'plan-edit-start', itemId: 'msi-1215-1' })
  const editHtml = await render(editing)
  assertIncludes(editHtml, [
    '内容方向',
    '建议优先捕捉（可选）',
    'AI 优化方向（示例）',
    '专业价值',
    '用户互动',
    '业务证明',
    '真人生活',
    '保存',
    '取消',
    'value="AI 写出来不像我？先看资料准备了三件事"',
  ])
  const assisted = await render(apply(editing, { type: 'plan-edit-assist' }))
  assertIncludes(assisted, ['示例建议（未调用模型）', '采用建议', '建议将内容方向调整为'])
  const editError = await render(apply(editing, { type: 'plan-edit-change', patch: { topic: '' } }, { type: 'plan-edit-save' }))
  assertIncludes(editError, ['选题不能为空。'])

  // 草稿排期未确认：显示确认按钮与空日提示
  const draft = apply(
    confirmed,
    { type: 'plan-revision-change', value: '更口语一点' },
    { type: 'plan-revise' },
    { type: 'running-complete' },
  )
  const draftHtml = await render(draft)
  assertIncludes(draftHtml, ['草稿', '确认并保存排期', '按意见重新生成排期'])
  assert.equal(draftHtml.includes('周排期已确认'), false)
  const emptyDayHtml = await render(apply(draft, { type: 'set-active-date', date: '2026-12-20' }))
  assertIncludes(emptyDayHtml, ['周日', '12-20', '这一天还没有排期内容'])

  const emptyWeekPlan = await render(apply(createInitialMomentsState(), { type: 'demo-empty-week' }, { type: 'open-overview' }, { type: 'shift-week', delta: 0 }))
  assert.ok(emptyWeekPlan.includes('这一周还没有排期'))
})

test('U9 SSR 今日素材：排期条、补充素材输入、填入示例、跳过按钮与确认弹层', async () => {
  const base = apply(createInitialMomentsState(), { type: 'open-day', date: '2026-12-17' })
  const html = await render(base)
  assertIncludes(html, [
    'data-current-view="material"',
    '准备今日素材',
    '今日排期 1 条',
    '周四',
    '12-17',
    '未手动补充时，会沿用排期里的选题与自动建议（示例）。',
    '排期条目 01',
    '真人生活 · 发布顺序 01',
    '收工前十分钟，把今天的改稿原因记在便签里。',
    '建议优先捕捉：便签与键盘俯拍（示例图）。',
    '今日补充素材（可选）',
    '填入示例素材',
    '跳过素材直接生成',
    '生成今日文案',
    '返回总览',
  ])
  const confirmHtml = await render(apply(base, { type: 'material-open-skip' }))
  assertIncludes(confirmHtml, [
    '没有补充素材，也可以先生成一版',
    'role="dialog"',
    '返回补充',
    '继续生成示例',
    '会沿用当前排期里的内容方向、选题与建议',
  ])
  const filled = await render(apply(base, { type: 'material-fill-sample' }))
  assert.ok(filled.includes('今天真实片段（示例）'))
})

test('U9 SSR 今日内容：内容卡、示例/手动编辑标记、当前版本、操作按钮与空态', async () => {
  const base = apply(createInitialMomentsState(), { type: 'open-day', date: '2026-12-15' })
  const html = await render(base)
  assertIncludes(html, [
    'data-current-view="day-content"',
    '今日朋友圈内容',
    '今日主题：AI 写出来不像我？先看资料准备了三件事',
    '今日共 2 条',
    '周二',
    '12-15',
    '01 · AI 写出来不像我？先看资料准备了三件事',
    '02 · 客户问：AI 写出来会不会不像我？',
    '很多老板问我：AI 写出来会不会不像我？',
    '（手动编辑示例）',
    '当前采用：版本二 · 实操记录版',
    '当前采用：版本一 · 问答整理版 · 已手动编辑',
    '已手动编辑',
    '查看详情',
    '复制',
    '重新准备素材并生成',
    '不会写入剪贴板或持久存储',
  ])
  assert.equal((html.match(/class="mr-content-card"/g) ?? []).length, 2)

  // 空态（12-18 当天只有排期、无内容）
  const emptyState: MomentsRefState = {
    ...createInitialMomentsState(),
    view: 'day-content',
    activeDate: '2026-12-18',
  }
  const empty = await render(emptyState)
  assertIncludes(empty, ['今日朋友圈内容', '今日共 0 条', '今天还没有文案', '准备素材并生成'])
})

test('U9 SSR 内容详情抽屉：版本标签、正文与提示、编辑态、采用块、优化指令与重写按钮', async () => {
  const base = apply(createInitialMomentsState(), { type: 'open-drawer', contentId: 'mct-1215-1' })
  const html = await render(base)
  assertIncludes(html, [
    'role="dialog"',
    '内容详情（示例）',
    '周二 12-15 · 第 1 条',
    '选题',
    'AI 写出来不像我？先看资料准备了三件事',
    '版本一',
    '版本二',
    '版本三',
    '资料准备版',
    '实操记录版',
    '观点拆解版',
    '版本二 · 实操记录版',
    '当前采用',
    '示例',
    '很多老板问我：AI 写出来会不会不像我？',
    '配图建议：',
    '自然承接：',
    '电脑旁的便签与键盘，自然光（示例图）',
    '下一条接着发“改稿前后对比”。',
    '复制正文',
    '编辑正文',
    '优化指令',
    '重新生成三个版本',
    'disabled=""',
  ])
  assert.equal(html.includes('mr-drawer__adopt'), false)

  // 查看未采用版本：出现采用块
  const viewing = apply(base, { type: 'drawer-view-version', version: 0 })
  const viewHtml = await render(viewing)
  assertIncludes(viewHtml, [
    '版本一 · 资料准备版',
    '当前采用「版本二」',
    '采用版本一',
    '想让 AI 写出来的内容像自己',
  ])
  assert.equal(viewHtml.includes('当前采用「版本二」，采用「版本一」后会替换今日卡片展示的正文（仅当前页面示例）。'), true)

  // 编辑态
  const editing = apply(base, { type: 'drawer-edit-start' })
  const editHtml = await render(editing)
  assertIncludes(editHtml, ['编辑正文（仅当前页面预览）', '保存编辑', '取消', 'mr-drawer__edit'])
  assert.ok(editHtml.includes('很多老板问我：AI 写出来会不会不像我？'))

  // 重写进行中按钮禁用
  const rewriting = apply(base, { type: 'drawer-instruction-change', value: '更口语化' })
  assert.equal(rewriting.drawer.instruction, '更口语化')
  const rewriteDisabledHtml = await render(rewriting)
  assert.equal(rewriteDisabledHtml.includes('重新生成三个版本'), true)
})

test('U9 SSR 示例运行态：周排期 / 今日文案 / 改写三种标题、五阶段进度、停止返回与失败示例', async () => {
  const planRun = apply(createInitialMomentsState(), { type: 'open-config' }, { type: 'config-fill-example' }, { type: 'config-submit' })
  const planHtml = await render(planRun)
  assertIncludes(planHtml, [
    'data-current-view="running"',
    '正在生成周排期',
    '按规划模式、发布节奏与经营目标整理一周示例排期。',
    '停止',
    '返回总览',
    '示例运行：以下步骤与进度均为预置演示，不连接真实模型、不消耗额度',
    '朋友圈周排期 · 示例运行',
    '示例阶段 1 / 5',
    '示例生成中',
    '校验员',
    '时令检索',
    '规划写手',
    '结构校验',
    '整理',
    '正在归一化并校验规划输入',
    '查看示例输出片段（不是实时模型输出）',
    'role="progressbar"',
    'aria-valuenow="20"',
  ])

  const copyRun = apply(createInitialMomentsState(), { type: 'open-day', date: '2026-12-17' }, { type: 'material-fill-sample' }, { type: 'run-copy' })
  assertIncludes(await render(copyRun), ['正在生成今日文案', '今日朋友圈文案 · 示例运行', '硬校验', '示例阶段 1 / 5'])

  const rewriteRun = apply(createInitialMomentsState(), { type: 'open-drawer', contentId: 'mct-1215-1' }, { type: 'drawer-instruction-change', value: '更口语化' }, { type: 'drawer-rewrite' })
  assertIncludes(await render(rewriteRun), ['正在按优化指令重写文案', '文案改写 · 示例运行', '人设对齐'])

  const failedRun = await render(apply(createInitialMomentsState(), { type: 'demo-running-error' }))
  assertIncludes(failedRun, [
    '示例运行未完成',
    '示例失败',
    '排期结构校验未通过',
    '重新开始示例进度',
    '失败示例',
    '示例失败：排期结构校验未通过——第 4 天缺少内容方向。',
    'role="alert"',
  ])
})

test('U9 SSR 反馈页：缺人设 / 输入不完整 / 质量检查失败 / 未知错误与恢复按钮', async () => {
  const profileHtml = await render(apply(createInitialMomentsState(), { type: 'demo-feedback', code: 'USER_PROFILE_REQUIRED' }))
  assertIncludes(profileHtml, [
    'data-current-view="feedback"',
    '还缺人设卡',
    '还没有选择人设卡',
    '请先选择示例人设，再重新点击生成。',
    '返回上一步',
    '去选择示例人设',
    '不会自动重试任何真实模型或服务',
  ])
  const qcHtml = await render(apply(createInitialMomentsState(), { type: 'demo-feedback', code: 'QC_FAILED' }))
  assertIncludes(qcHtml, [
    '这次示例生成没有完成',
    '示例结果未通过质量检查：检测到无来源的数字表达。',
    '请补充可核对的来源，或删去具体数字。',
    '返回修改',
    '回到上一步重试',
  ])
  const invalidHtml = await render(apply(createInitialMomentsState(), { type: 'demo-feedback', code: 'INVALID_INPUT' }))
  assertIncludes(invalidHtml, ['还差一项关键信息', '示例输入不完整', '本周排期状态', '返回修改'])
  assert.equal(invalidHtml.includes('回到上一步重试'), false)
})

test('U9 SSR 导出弹层、月历弹层与提示条：仅预览不下载；月历状态、今天与选中周', async () => {
  const exportOpen = apply(createInitialMomentsState(), { type: 'open-export' })
  const openHtml = await render(exportOpen)
  assertIncludes(openHtml, [
    '导出朋友圈内容（示例）',
    '导出 Markdown（仅预览）',
    'value="2026-12-14"',
    'value="2026-12-20"',
    '真实下载已关闭',
    '开始日期',
    '结束日期',
  ])
  const previewHtml = await render(apply(exportOpen, { type: 'export-markdown' }))
  assertIncludes(previewHtml, [
    '导出预览（示例，不下载）',
    '复制预览文本',
    '# 朋友圈运营导出预览（示例）',
    '&gt; 2026-12-14 至 2026-12-20',
    '### 01 · AI 写出来不像我？先看资料准备了三件事',
    '（手动编辑示例）',
    '&gt; 该条尚未生成文案（示例占位）。',
  ])
  const invalidExport = apply(exportOpen, { type: 'export-start', value: '2026-12-30' }, { type: 'export-markdown' })
  assertIncludes(await render(invalidExport), ['开始日期不能晚于结束日期。'])

  const calendar = apply(createInitialMomentsState(), { type: 'open-calendar' })
  const calHtml = await render(calendar)
  assertIncludes(calHtml, [
    'role="dialog"',
    '朋友圈排期月历（示例）',
    '2026年12月',
    '当前视图周：12月14日 - 12月20日',
    '2026-12-15 周二 · 已出稿',
    '2026-12-16 周三 · 生成失败',
    '2026-12-17 周四 · 待生成',
    '2026-12-18 周五 · 生成中',
    '2026-12-22 周二 · 待生成',
    '今天：2026-12-17（虚构样例日期）',
    '已出稿',
    '生成失败',
    '暂无排期',
    '上个月',
    '下个月',
  ])
  const nextMonth = await render(apply(calendar, { type: 'calendar-shift', delta: 1 }))
  assertIncludes(nextMonth, ['2027年1月', '2027-01-01 周五 · 暂无排期'])

  // 提示条：预览提示与错误提示都有可关闭按钮
  const noticeState = apply(createInitialMomentsState(), { type: 'quick-pick-idea' })
  const noticeHtml = await render(noticeState)
  assertIncludes(noticeHtml, [
    'class="mr-notice mr-notice--preview"',
    'role="status"',
    'UI 预览',
    '仅用于界面演示，未连接真实服务',
    '不会调用模型、上传、写入持久存储或生成真实文件',
    '关闭提示',
  ])
})

test('U9 SSR 初始状态注入与空状态：空产品/空周/空内容/空排期均渲染出可操作入口', async () => {
  // 注入初始状态只影响当前组件，不污染下一次默认渲染
  const custom = createInitialMomentsState()
  custom.view = 'quick'
  custom.quick.input = '来自 initialState 的输入'
  const customHtml = await render(custom)
  assertIncludes(customHtml, ['class="moments-ref"', '来自 initialState 的输入'])
  const defaults = await render()
  assert.equal(defaults.includes('来自 initialState 的输入'), false)

  // 没有示例作品与没有结果的快捷创作也给出可理解提示
  const emptyWorks = createInitialMomentsState()
  emptyWorks.quick.works = []
  emptyWorks.quick.input = ''
  emptyWorks.quick.productId = ''
  const emptyQuickHtml = await render(emptyWorks)
  assertIncludes(emptyQuickHtml, ['还没有示例作品记录，生成后可点「存为示例作品」。', '不使用产品资料（本次不关联产品）', '已关闭'])

  // 空周配置表单 + 缺失人设提示条
  const noPersona = apply(createInitialMomentsState(), { type: 'select-persona', id: null })
  assertIncludes(await render(noPersona), ['未选择人设卡（可在右上角切换）', '未选择人设：生成今日文案前会被提示先选择'])
})
