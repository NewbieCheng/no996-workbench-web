import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'esbuild'
import * as model from '../../../src/features/account/ui-reference/model.ts'
import * as fixtures from '../../../src/features/account/ui-reference/fixtures.ts'

/* -------------------------------------------------------------------------- */
/* 辅助                                                                        */
/* -------------------------------------------------------------------------- */

const ROOT = process.cwd()
const FEATURE_DIR = join(ROOT, 'src', 'features', 'account', 'ui-reference')

function read(name: string): string {
  return readFileSync(join(FEATURE_DIR, name), 'utf8')
}

function featureFiles(extension: string): string[] {
  return readdirSync(FEATURE_DIR).filter((name) => name.endsWith(extension)).sort()
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
}

function importSpecifiers(source: string): string[] {
  const cleaned = stripComments(source)
  return [
    ...[...cleaned.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]!),
    ...[...cleaned.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)].map((match) => match[1]!),
  ]
}

function cssSelectors(css: string): string[] {
  let source = stripComments(css)
  source = source.replace(/@keyframes\s+[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
  source = source.replace(/@(?:media|container)[^{]+\{/g, '')
  const selectors: string[] = []
  for (const match of source.matchAll(/([^{}]+)\{/g)) {
    const prelude = match[1]!.trim()
    if (!prelude || prelude.startsWith('@')) continue
    for (const part of prelude.split(',')) {
      const selector = part.trim()
      if (selector) selectors.push(selector)
    }
  }
  return selectors
}

function apply(
  state: model.AccountReferenceState,
  ...actions: model.AccountReferenceAction[]
): model.AccountReferenceState {
  return actions.reduce((current, action) => model.accountReferenceReducer(current, action), state)
}

let bundlePromise: Promise<Record<string, any>> | null = null

async function loadBundle(): Promise<Record<string, any>> {
  if (!bundlePromise) {
    bundlePromise = (async () => {
      const entry = [
        "import { createElement } from 'react'",
        "import { renderToStaticMarkup } from 'react-dom/server'",
        "import AccountReferencePage from './src/features/account/ui-reference/AccountReferencePage.tsx'",
        'export { createElement, renderToStaticMarkup, AccountReferencePage }',
      ].join('\n')
      const result = await build({
        stdin: {
          contents: entry,
          resolveDir: ROOT,
          loader: 'tsx',
          sourcefile: 'account-reference-render-entry.tsx',
        },
        bundle: true,
        format: 'cjs',
        platform: 'node',
        target: 'node22',
        jsx: 'automatic',
        write: false,
        outfile: 'account-reference-render.cjs',
        loader: { '.css': 'empty' },
        define: { 'process.env.NODE_ENV': '"production"' },
        logLevel: 'silent',
      })
      const outfile = join(tmpdir(), `dsh-account-reference-${process.pid}-${Date.now()}.cjs`)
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

async function render(state?: model.AccountReferenceState): Promise<string> {
  const mod = await loadBundle()
  const props: Record<string, unknown> = {}
  if (state) props.initialState = state
  return mod.renderToStaticMarkup(mod.createElement(mod.AccountReferencePage, props)) as string
}

/* -------------------------------------------------------------------------- */
/* 静态边界                                                                    */
/* -------------------------------------------------------------------------- */

test('U13 账号与资产源文件只依赖 React、图标、共享只读 ui-reference 与本目录模块/样式', () => {
  const files = [...featureFiles('.ts'), ...featureFiles('.tsx')]
  assert.ok(files.includes('AccountReferencePage.tsx'))
  assert.ok(files.includes('model.ts'))
  assert.ok(files.includes('fixtures.ts'))
  const allowedExact = new Set(['react', 'lucide-react', '../../../local/ui-reference/index.ts'])
  for (const file of files) {
    const source = stripComments(read(file))
    for (const specifier of importSpecifiers(source)) {
      if (specifier.startsWith('./')) continue
      assert.ok(allowedExact.has(specifier), `${file} 导入了未允许的依赖 ${specifier}`)
    }
  }
  const page = stripComments(read('AccountReferencePage.tsx'))
  assert.ok(page.includes('export default function AccountReferencePage'))
})

test('U13 账号与资产源码不调用旧 Auth / API / 存储 / 网络 / 剪贴板或危险 HTML', () => {
  const files = [...featureFiles('.ts'), ...featureFiles('.tsx')]
  const combined = files.map((file) => stripComments(read(file))).join('\n')
  const forbidden: Array<[string, RegExp]> = [
    ['fetch', /\bfetch\s*\(/],
    ['XMLHttpRequest', /\bXMLHttpRequest\b/],
    ['WebSocket', /\bWebSocket\b/],
    ['EventSource', /\bEventSource\b/],
    ['sendBeacon', /\bsendBeacon\b/],
    ['localStorage', /\blocalStorage\b/],
    ['sessionStorage', /\bsessionStorage\b/],
    ['indexedDB', /\bindexedDB\b/],
    ['navigator', /\bnavigator\b/],
    ['document', /\bdocument\./],
    ['window', /\bwindow\./],
    ['clipboard', /\bclipboard\b/i],
    ['dangerouslySetInnerHTML', /\bdangerouslySetInnerHTML\b/],
    ['innerHTML', /\binnerHTML\b/],
    ['eval', /\beval\s*\(/],
    ['new Function', /\bnew\s+Function\b/],
    ['FileReader', /\bFileReader\b/],
    ['createObjectURL', /\bcreateObjectURL\b/],
    ['Blob', /\bnew\s+Blob\b/],
    ['FormData', /\bnew\s+FormData\b/],
    ['anchor tag', /<a\b/],
    ['download attribute', /\bdownload\s*=/],
    ['iframe tag', /<iframe\b/i],
    ['postMessage', /\bpostMessage\b/],
    ['old Auth / API', /useAuth|AuthContext|getAccessToken|axios|api\.get|api\.post|getCurrentTenantInfo|\/account\/balance|\/account\/ledgers|currentSpace|userEmail|toastSuccess|useNavigate/],
    ['old services/api/auth imports', /(?:@\/services|src\/services|@\/api|src\/api|@\/auth|services\/workbench-tasks)/],
    ['external URL', /https?:\/\//],
  ]
  for (const [name, pattern] of forbidden) {
    assert.equal(pattern.test(combined), false, `源码不得使用 ${name}`)
  }
})

test('U13 账号与资产的 fixtures/model/types 为纯模块：无 React、DOM、计时器、随机数或当前时间', () => {
  const combined = ['fixtures.ts', 'model.ts', 'types.ts'].map((file) => stripComments(read(file))).join('\n')
  for (const token of [
    'react',
    'lucide-react',
    'document.',
    'window.',
    'navigator',
    'localStorage',
    'sessionStorage',
    'indexedDB',
    'setTimeout',
    'setInterval',
    'requestAnimationFrame',
    'Math.random',
    'Date.now',
    'new Date',
    'structuredClone',
    'require(',
    'process.',
    'fetch(',
    'XMLHttpRequest',
    'WebSocket',
  ]) {
    assert.equal(combined.includes(token), false, `纯模块不得包含 ${token}`)
  }
  for (const file of ['fixtures.ts', 'model.ts', 'types.ts']) {
    for (const specifier of importSpecifiers(stripComments(read(file)))) {
      assert.ok(specifier.startsWith('./'), `${file} 只能导入本目录模块，发现 ${specifier}`)
    }
  }
})

/* -------------------------------------------------------------------------- */
/* 样式                                                                        */
/* -------------------------------------------------------------------------- */

test('U13 账号与资产样式全部限定在 .accref-root 下并复用本仓主题令牌', () => {
  const css = stripComments(read('account-reference.css'))
  const selectors = cssSelectors(css)
  assert.ok(css.length > 0)
  assert.ok(selectors.length > 80, `expected substantial scoped stylesheet, got ${selectors.length}`)
  for (const selector of selectors) {
    assert.ok(selector.startsWith('.accref-root'), `unscoped selector: ${selector}`)
  }
  assert.equal(/(^|[},])\s*(?:body|html|:root)\b/.test(css), false)
  for (const token of [
    'var(--primary)',
    'var(--primary-foreground)',
    'var(--card)',
    'var(--foreground)',
    'var(--muted-foreground)',
    'var(--muted)',
    'var(--border)',
    'var(--background)',
    'var(--ring)',
    'var(--destructive)',
  ]) {
    assert.ok(css.includes(token), `CSS 应复用令牌 ${token}`)
  }
  for (const token of ['--accref-success:', '--accref-warning:']) {
    assert.ok(css.includes(token), `CSS 应声明局部令牌 ${token}`)
  }
  assert.ok(css.includes('container-type: inline-size'))
  assert.ok(css.includes('@container'))
  assert.ok(css.includes('@media (max-width: 720px)'))
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'))
  assert.ok(css.includes(':focus-visible'))
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(css), false, '不得写死十六进制颜色')
  assert.equal(/@import\b/.test(css), false)
  assert.equal(/\burl\s*\(/.test(css), false)
  assert.equal(/!important/.test(css), false)
  const keyframes = [...css.matchAll(/@keyframes\s+([A-Za-z0-9_-]+)/g)].map((match) => match[1]!)
  assert.ok(keyframes.length >= 2)
  assert.ok(keyframes.every((name) => name.startsWith('accref-')), keyframes.join(','))
  assert.equal(/\.accref-root\s*\{[^}]*position:\s*fixed/.test(css), false)
  assert.equal(/position:\s*fixed/.test(css), false)
})

/* -------------------------------------------------------------------------- */
/* 虚构样例、资产计算、用量与账本筛选                                            */
/* -------------------------------------------------------------------------- */

test('U13 账号虚构样例：个人配置、四类资产、用量分项、6 条账本与 2 条服务说明', () => {
  const profile = fixtures.DEMO_ACCOUNT_PROFILE
  assert.ok(profile.displayName.includes('虚构'))
  assert.ok(profile.email.endsWith('@demo.example'))
  assert.ok(profile.uidLabel.includes('示例'))
  assert.ok(profile.tenantName.includes('虚构'))
  assert.ok(profile.planName.includes('示例'))
  assert.ok(profile.workspaceName.includes('虚构'))
  assert.equal(profile.spaceLabel, '个人空间')

  const balance = fixtures.DEMO_ACCOUNT_BALANCE
  assert.equal(balance.permanentPoints, 1280)
  assert.equal(balance.periodPoints, 320)
  assert.equal(balance.expertPoints, 80)
  assert.equal(balance.periodExpiresLabel, '2026-12-31 23:59')

  const usage = fixtures.DEMO_USAGE_ITEMS
  assert.equal(usage.length, 4)
  assert.equal(model.totalUsageUsed(usage), 380)
  assert.equal(model.totalUsageLimit(usage), 1400)
  assert.deepEqual(usage.map((item) => model.usagePercent(item)), [20, 35, 30, 30])

  const ledgers = fixtures.DEMO_LEDGER_ITEMS
  assert.equal(ledgers.length, 6)
  assert.equal(new Set(ledgers.map((item) => item.id)).size, 6)
  assert.equal(ledgers.every((item) => item.expertPointsDelta === 0), true)
  assert.equal(ledgers.every((item) => item.ownerLabel && item.timeLabel), true)
  assert.ok(ledgers.some((item) => item.title.includes('海报')))
  assert.ok(ledgers.some((item) => item.title.includes('数字人')))
  assert.equal(fixtures.DEMO_SERVICE_NOTES.length, 2)
  assert.equal(fixtures.DEMO_SERVICE_NOTES[0]!.title, '点数智能扣减')
  assert.equal(fixtures.DEMO_SERVICE_NOTES[1]!.title, '声音克隆与数字人定制')
  assert.ok(fixtures.ACCOUNT_SAMPLE_NOTICE.includes('示例'))
  assert.ok(fixtures.ACCOUNT_SAMPLE_PERIOD_LABEL.includes('示例'))
  assert.ok(fixtures.createInitialAccountProfile().displayName.includes('虚构'))
})

test('U13 账号样例构造器每次返回独立副本，不共享可变对象或数组', () => {
  const firstProfile = fixtures.createInitialAccountProfile()
  const secondProfile = fixtures.createInitialAccountProfile()
  assert.notEqual(firstProfile, secondProfile)
  assert.notEqual(firstProfile, fixtures.DEMO_ACCOUNT_PROFILE)
  firstProfile.displayName = '被本地修改'
  assert.ok(fixtures.createInitialAccountProfile().displayName.includes('虚构'))

  const firstUsage = fixtures.createInitialUsageItems()
  assert.notEqual(firstUsage, fixtures.DEMO_USAGE_ITEMS)
  assert.notEqual(firstUsage[0], fixtures.DEMO_USAGE_ITEMS[0])
  firstUsage[0]!.used = 9999
  assert.equal(fixtures.createInitialUsageItems()[0]!.used, 120)

  const firstLedgers = fixtures.createInitialLedgerItems()
  assert.notEqual(firstLedgers, fixtures.DEMO_LEDGER_ITEMS)
  assert.notEqual(firstLedgers[0], fixtures.DEMO_LEDGER_ITEMS[0])
  firstLedgers[0]!.pointsDelta = 999999
  assert.equal(fixtures.createInitialLedgerItems()[0]!.pointsDelta, 320)

  const firstServices = fixtures.createInitialServiceNotes()
  assert.notEqual(firstServices, fixtures.DEMO_SERVICE_NOTES)
  firstServices[0]!.title = '被修改'
  assert.equal(fixtures.createInitialServiceNotes()[0]!.title, '点数智能扣减')

  const firstBalance = fixtures.createInitialAccountBalance()
  assert.notEqual(firstBalance, fixtures.DEMO_ACCOUNT_BALANCE)
  firstBalance.permanentPoints = 0
  assert.equal(fixtures.createInitialAccountBalance().permanentPoints, 1280)
})

test('U13 积分格式化、总可用积分、用量百分比与账本汇总/筛选均为纯函数', () => {
  assert.equal(model.formatPoints(0), '0')
  assert.equal(model.formatPoints(320), '320')
  assert.equal(model.formatPoints(1600), '1,600')
  assert.equal(model.formatPoints(1234567), '1,234,567')
  assert.equal(model.formatPoints(-396), '-396')
  assert.equal(model.formatPoints(12.6), '13')
  assert.equal(model.formatPoints(Number.NaN), '0')
  assert.equal(model.formatSignedPoints(320), '+320 点')
  assert.equal(model.formatSignedPoints(1000), '+1,000 点')
  assert.equal(model.formatSignedPoints(-80), '-80 点')
  assert.equal(model.formatSignedPoints(0), '0 点')
  assert.equal(model.formatSignedPoints(Number.NaN), '0 点')

  assert.equal(model.totalAvailablePoints(fixtures.DEMO_ACCOUNT_BALANCE), 1600)
  assert.equal(model.totalAvailablePoints({ permanentPoints: 0, periodPoints: 0, expertPoints: 99, periodExpiresLabel: '' }), 0, '专家积分不计入总可用积分')

  assert.equal(model.usagePercent({ id: 'x', label: 'x', hint: '', used: 120, limit: 600 }), 20)
  assert.equal(model.usagePercent({ id: 'x', label: 'x', hint: '', used: 600, limit: 600 }), 100)
  assert.equal(model.usagePercent({ id: 'x', label: 'x', hint: '', used: 700, limit: 600 }), 100)
  assert.equal(model.usagePercent({ id: 'x', label: 'x', hint: '', used: -5, limit: 600 }), 0)
  assert.equal(model.usagePercent({ id: 'x', label: 'x', hint: '', used: 10, limit: 0 }), 0)
  assert.equal(model.usagePercent({ id: 'x', label: 'x', hint: '', used: 10, limit: Number.NaN }), 0)
  assert.equal(model.totalUsageUsed([{ id: 'a', label: '', hint: '', used: 10, limit: 20 }, { id: 'b', label: '', hint: '', used: Number.NaN, limit: 0 }]), 10)
  assert.equal(model.totalUsageLimit([{ id: 'a', label: '', hint: '', used: 10, limit: 20 }]), 20)

  const ledgers = fixtures.DEMO_LEDGER_ITEMS
  assert.deepEqual(model.filterLedgers(ledgers, 'all').map((item) => item.id), ledgers.map((item) => item.id))
  assert.notEqual(model.filterLedgers(ledgers, 'all'), ledgers, 'all 返回副本')
  assert.deepEqual(model.filterLedgers(ledgers, 'credit').map((item) => item.id), ['ledger-001', 'ledger-004'])
  assert.deepEqual(model.filterLedgers(ledgers, 'debit').map((item) => item.id), ['ledger-002', 'ledger-003', 'ledger-005', 'ledger-006'])
  assert.deepEqual(model.filterLedgers(ledgers, 'expert'), [])
  assert.deepEqual(model.ledgerTotals(ledgers), { creditTotal: 1320, debitTotal: -396, netTotal: 924, expertNet: 0 })
  assert.equal(model.ledgerTotals([]).netTotal, 0)
  assert.deepEqual(model.LEDGER_FILTERS.map((item) => item.value), ['all', 'credit', 'debit', 'expert'])
  assert.equal(model.ledgerFilterLabel('all'), '全部记录')
  assert.equal(model.ledgerFilterLabel('credit'), '入账')
  assert.equal(model.ledgerFilterLabel('debit'), '消耗')
  assert.equal(model.ledgerFilterLabel('expert'), '专家积分')
  assert.ok(model.ledgerEmptyCopy('expert').title.includes('暂无专家积分流水'))
  assert.ok(model.ledgerEmptyCopy('credit').title.includes('暂无入账记录'))
  assert.ok(model.ledgerEmptyCopy('debit').title.includes('暂无消耗记录'))
  assert.equal(model.ledgerEmptyCopy('all').title, '暂无新的账本扣减记录')

  // 原样例没有被筛选函数修改。
  assert.equal(ledgers.length, 6)
  assert.equal(ledgers[0]!.pointsDelta, 320)
})

test('U13 账号 reducer：筛选切换、刷新资产计数、未知动作与不可变性', () => {
  const initial = model.createInitialAccountState()
  assert.deepEqual(initial, { ledgerFilter: 'all', refreshCount: 0 })
  const snapshot = JSON.stringify(initial)

  let state = apply(initial, { type: 'set-ledger-filter', filter: 'credit' })
  assert.equal(state.ledgerFilter, 'credit')
  assert.equal(state.refreshCount, 0)
  state = apply(state, { type: 'refresh-assets' })
  assert.equal(state.refreshCount, 1)
  assert.equal(state.ledgerFilter, 'credit')
  state = apply(state, { type: 'refresh-assets' }, { type: 'set-ledger-filter', filter: 'debit' })
  assert.equal(state.refreshCount, 2)
  assert.equal(state.ledgerFilter, 'debit')
  assert.notEqual(state, initial)
  assert.equal(JSON.stringify(initial), snapshot)

  const unknown = model.accountReferenceReducer(state, { type: 'unknown-action' } as never)
  assert.equal(unknown, state)

  const initialAgain = model.createInitialAccountState()
  assert.notEqual(initialAgain, initial)
  initialAgain.refreshCount = 99
  assert.equal(model.createInitialAccountState().refreshCount, 0)
})

/* -------------------------------------------------------------------------- */
/* SSR                                                                         */
/* -------------------------------------------------------------------------- */

test('U13 账号默认页：虚构个人配置、四项资产、用量进度、服务说明与账本记录均可渲染', async () => {
  const html = await render()
  assert.ok(html.includes('data-testid="account-reference-page"'))
  assert.ok(html.includes('accref-root'))
  assert.ok(html.includes('账号与资产'))
  assert.ok(html.includes('UI 预览'))
  assert.ok(html.includes('虚构个人配置'))
  assert.ok(html.includes('充值积分'))
  assert.ok(html.includes('刷新资产'))
  assert.ok(html.includes('当前登录账户'))
  assert.ok(html.includes('林小满（虚构）'))
  assert.ok(html.includes('lin.xiaoman@demo.example'))
  assert.ok(html.includes('#100086（示例）'))
  assert.ok(html.includes('个人空间'))
  assert.ok(html.includes('小满内容工作室（虚构）'))
  assert.ok(html.includes('默认工作区 · 虚构素材间'))
  assert.ok(html.includes('进阶版（示例）'))
  assert.ok(html.includes('2027-01-05 续费（示例）'))
  assert.ok(html.includes('内容主理人'))

  assert.ok(html.includes('data-testid="asset-total"'))
  assert.ok(html.includes('1,600'))
  assert.ok(html.includes('总可用积分'))
  assert.ok(html.includes('临时 / 本期积分'))
  assert.ok(html.includes('320'))
  assert.ok(html.includes('到期 2026-12-31 23:59'))
  assert.ok(html.includes('优先抵扣'))
  assert.ok(html.includes('永久积分'))
  assert.ok(html.includes('1,280'))
  assert.ok(html.includes('专家 / 高级积分'))
  assert.ok(html.includes('永久 1,280 点 + 本期 320 点（示例）'))

  assert.ok(html.includes('本期资产用量'))
  assert.ok(html.includes('2026-12 账期（示例）'))
  assert.ok(html.includes('已用 380 / 1,400 点'))
  for (const label of ['文本与脚本创作', '图片与海报生成', '配音与音频合成', '短视频与数字人']) {
    assert.ok(html.includes(label), `缺少用量分项 ${label}`)
  }
  assert.equal((html.match(/role="progressbar"/g) ?? []).length, 5)
  for (const value of ['aria-valuenow="20"', 'aria-valuenow="35"', 'aria-valuenow="30"', 'aria-valuenow="27"']) {
    assert.ok(html.includes(value), `缺少用量进度 ${value}`)
  }

  assert.ok(html.includes('增值服务与资产说明'))
  assert.ok(html.includes('点数智能扣减'))
  assert.ok(html.includes('声音克隆与数字人定制'))
  assert.ok(html.includes('所有积分划扣均受实时账本监控，操作透明可查'))
  assert.ok(html.includes('仅展示说明') || html.includes('仅展示'))

  assert.ok(html.includes('近期账本记录'))
  assert.ok(html.includes('data-testid="account-ledger-list"'))
  assert.equal((html.match(/data-testid="account-ledger-row"/g) ?? []).length, 6)
  for (const title of ['进阶版月度积分入账（示例）', 'AI 海报生成 · 4 张（示例）', '配音工坊合成 · 3 条（示例）', '积分补充包入账（示例）', '短视频脚本优化 · 12 次（示例）', '数字人口播视频 · 1 条（示例）']) {
    assert.ok(html.includes(title), `缺少账本流水 ${title}`)
  }
  for (const amount of ['+320 点', '-80 点', '-36 点', '+1,000 点', '-120 点', '-160 点']) {
    assert.ok(html.includes(amount), `缺少积分变动 ${amount}`)
  }
  assert.ok(html.includes('+1,320 点'))
  assert.ok(html.includes('-396 点'))
  assert.ok(html.includes('全部记录'))
  assert.ok(html.includes('入账'))
  assert.ok(html.includes('消耗'))
  assert.ok(html.includes('专家积分'))
  assert.ok(html.includes('生成、上传、导出与历史均为界面演示'))

  assert.equal(html.includes('<a '), false)
  assert.equal(html.includes('<iframe'), false)
  assert.equal(html.includes('<script'), false)
  assert.equal(html.includes('data-testid="account-page-notice"'), false)
  assert.equal(html.includes('data-testid="account-ledger-empty"'), false)
})

test('U13 账号筛选态：入账 / 消耗列表、专家积分空态与刷新次数徽标', async () => {
  const credit = await render({
    ...model.createInitialAccountState(),
    ledgerFilter: 'credit',
  })
  assert.equal((credit.match(/data-testid="account-ledger-row"/g) ?? []).length, 2)
  assert.ok(credit.includes('进阶版月度积分入账（示例）'))
  assert.ok(credit.includes('积分补充包入账（示例）'))
  assert.equal(credit.includes('AI 海报生成 · 4 张（示例）'), false)
  assert.ok(credit.includes('当前筛选「入账」'))

  const debitState = apply(model.createInitialAccountState(), { type: 'set-ledger-filter', filter: 'debit' })
  const debit = await render(debitState)
  assert.equal((debit.match(/data-testid="account-ledger-row"/g) ?? []).length, 4)
  assert.ok(debit.includes('当前筛选「消耗」'))
  assert.equal(debit.includes('进阶版月度积分入账（示例）'), false)

  const emptyState = apply(
    model.createInitialAccountState(),
    { type: 'set-ledger-filter', filter: 'expert' },
    { type: 'refresh-assets' },
    { type: 'refresh-assets' },
  )
  const empty = await render(emptyState)
  assert.ok(empty.includes('data-testid="account-ledger-empty"'))
  assert.ok(empty.includes('暂无专家积分流水（示例）'))
  assert.ok(empty.includes('当前账期没有专家 / 高级积分变动记录'))
  assert.ok(empty.includes('查看全部记录'))
  assert.ok(empty.includes('data-testid="account-refresh-count"'))
  assert.ok(empty.includes('预览刷新 ×2'))
  assert.equal(empty.includes('data-testid="account-ledger-row"'), false)
  assert.equal(empty.includes('data-testid="account-ledger-list"'), false)
  assert.equal(empty.includes('当前筛选「专家积分」'), true)
})

test('U13 账号源码保留原版主要标签与分区，无未实现占位文字', () => {
  const combined = [...featureFiles('.ts'), ...featureFiles('.tsx')].map((file) => read(file)).join('\n')
  for (const label of [
    '当前登录账户',
    '总可用积分',
    '临时 / 本期积分',
    '永久积分',
    '专家 / 高级积分',
    '消费时优先抵扣',
    '点数智能扣减',
    '声音克隆与数字人定制',
    '近期账本记录',
    '暂无新的账本扣减记录',
    '充值积分',
    '刷新资产',
    '本期资产用量',
    '虚构邮箱',
  ]) {
    assert.ok(combined.includes(label), `源码应包含原版/预览标签：${label}`)
  }
  assert.equal(/TODO|FIXME|即将上线|敬请期待|后续实现/.test(combined), false)
})
