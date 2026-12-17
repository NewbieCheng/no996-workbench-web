import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'esbuild'
import * as model from '../../../src/features/membership/ui-reference/model.ts'
import * as fixtures from '../../../src/features/membership/ui-reference/fixtures.ts'

/* -------------------------------------------------------------------------- */
/* 辅助                                                                        */
/* -------------------------------------------------------------------------- */

const ROOT = process.cwd()
const FEATURE_DIR = join(ROOT, 'src', 'features', 'membership', 'ui-reference')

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
  state: model.MembershipReferenceState,
  ...actions: model.MembershipAction[]
): model.MembershipReferenceState {
  return actions.reduce((current, action) => model.membershipReferenceReducer(current, action), state)
}

function initialWith(...actions: model.MembershipAction[]): model.MembershipReferenceState {
  return apply(model.createInitialMembershipState(), ...actions)
}

let bundlePromise: Promise<Record<string, any>> | null = null

async function loadBundle(): Promise<Record<string, any>> {
  if (!bundlePromise) {
    bundlePromise = (async () => {
      const entry = [
        "import { createElement } from 'react'",
        "import { renderToStaticMarkup } from 'react-dom/server'",
        "import MembershipReferencePage from './src/features/membership/ui-reference/MembershipReferencePage.tsx'",
        'export { createElement, renderToStaticMarkup, MembershipReferencePage }',
      ].join('\n')
      const result = await build({
        stdin: {
          contents: entry,
          resolveDir: ROOT,
          loader: 'tsx',
          sourcefile: 'membership-reference-render-entry.tsx',
        },
        bundle: true,
        format: 'cjs',
        platform: 'node',
        target: 'node22',
        jsx: 'automatic',
        write: false,
        outfile: 'membership-reference-render.cjs',
        loader: { '.css': 'empty' },
        define: { 'process.env.NODE_ENV': '"production"' },
        logLevel: 'silent',
      })
      const outfile = join(tmpdir(), `dsh-membership-reference-${process.pid}-${Date.now()}.cjs`)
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

async function render(state?: model.MembershipReferenceState): Promise<string> {
  const mod = await loadBundle()
  const props: Record<string, unknown> = {}
  if (state) props.initialState = state
  return mod.renderToStaticMarkup(mod.createElement(mod.MembershipReferencePage, props)) as string
}

/* -------------------------------------------------------------------------- */
/* 静态边界                                                                    */
/* -------------------------------------------------------------------------- */

test('U13 会员方案源文件只依赖 React、图标、共享只读 ui-reference 与本目录模块/样式', () => {
  const files = [...featureFiles('.ts'), ...featureFiles('.tsx')]
  assert.ok(files.includes('MembershipReferencePage.tsx'))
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
  const page = stripComments(read('MembershipReferencePage.tsx'))
  assert.ok(page.includes('export default function MembershipReferencePage'))
})

test('U13 会员方案源码不调用旧 Auth / 支付 / 嵌入页 / 网络 / 存储 / 剪贴板或危险 HTML', () => {
  const combined = [...featureFiles('.ts'), ...featureFiles('.tsx')].map((file) => stripComments(read(file))).join('\n')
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
    ['form tag', /<form\b/],
    ['input tag', /<input\b/],
    ['download attribute', /\bdownload\s*=/],
    ['iframe tag', /<iframe\b/i],
    ['video tag', /<video\b/i],
    ['postMessage', /\bpostMessage\b/],
    ['old Auth / API / recharge', /useAuth|AuthContext|getAccessToken|NO996_PAYMENT|NO996_AUTH_TOKEN|\/account\/balance|\/console\/embed|recharge\?|api\.get|api\.post|axios|toastSuccess|currentSpace|userEmail/],
    ['payment SDK / QR', /QRCode|qrcode|stripe|alipay|wechatpay|checkout\.com|paypal/i],
    ['old services/api/auth imports', /(?:@\/services|src\/services|@\/api|src\/api|@\/auth|services\/workbench-tasks)/],
    ['external URL', /https?:\/\//],
  ]
  for (const [name, pattern] of forbidden) {
    assert.equal(pattern.test(combined), false, `源码不得使用 ${name}`)
  }
})

test('U13 会员方案的 fixtures/model/types 为纯模块：无 React、DOM、计时器、随机数或当前时间', () => {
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

test('U13 会员方案样式全部限定在 .mbrref-root 下并复用本仓主题令牌', () => {
  const css = stripComments(read('membership-reference.css'))
  const selectors = cssSelectors(css)
  assert.ok(css.length > 0)
  assert.ok(selectors.length > 80, `expected substantial scoped stylesheet, got ${selectors.length}`)
  for (const selector of selectors) {
    assert.ok(selector.startsWith('.mbrref-root'), `unscoped selector: ${selector}`)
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
    'var(--popover)',
  ]) {
    assert.ok(css.includes(token), `CSS 应复用令牌 ${token}`)
  }
  for (const token of ['--mbrref-success:', '--mbrref-warning:']) {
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
  assert.ok(keyframes.length >= 3)
  assert.ok(keyframes.every((name) => name.startsWith('mbrref-')), keyframes.join(','))
  assert.equal(/\.mbrref-root\s*\{[^}]*position:\s*fixed/.test(css), false)
  assert.ok(/\.mbrref-root \.mbrref-modal-backdrop\s*\{[^}]*position:\s*fixed/.test(css))
})

/* -------------------------------------------------------------------------- */
/* 虚构样例与克隆                                                               */
/* -------------------------------------------------------------------------- */

test('U13 会员虚构样例：四档方案、月付/年付价格、权益对比、积分包与示例余额', () => {
  assert.equal(fixtures.MEMBERSHIP_PLANS.length, 4)
  assert.deepEqual(fixtures.MEMBERSHIP_PLANS.map((plan) => plan.id), ['starter', 'plus', 'pro', 'team'])
  assert.deepEqual(fixtures.MEMBERSHIP_PLANS.map((plan) => plan.name), ['体验版', '进阶版', '专业版', '团队版'])
  assert.deepEqual(fixtures.MEMBERSHIP_PLANS.map((plan) => plan.monthlyPrice), [0, 39, 99, 299])
  assert.deepEqual(fixtures.MEMBERSHIP_PLANS.map((plan) => plan.yearlyPrice), [0, 359, 899, 2699])
  assert.deepEqual(fixtures.MEMBERSHIP_PLANS.map((plan) => plan.monthlyPoints), [50, 320, 800, 2600])
  assert.equal(fixtures.MEMBERSHIP_PLANS.filter((plan) => plan.recommended).map((plan) => plan.id).join(','), 'pro')
  assert.ok(fixtures.MEMBERSHIP_PLANS.every((plan) => plan.features.length >= 5 && plan.tagline.length > 0))
  assert.equal(fixtures.planById('plus').name, '进阶版')
  assert.equal(fixtures.planById('unknown' as never).id, 'plus', '未知方案回退到示例进阶版')

  assert.equal(fixtures.MEMBERSHIP_SAMPLE_CURRENT.planId, 'plus')
  assert.equal(fixtures.MEMBERSHIP_SAMPLE_CURRENT.cycle, 'monthly')
  assert.equal(fixtures.PLAN_ORDER.length, 4)
  assert.equal(fixtures.PLAN_BENEFIT_ROWS.length, 5)
  assert.ok(fixtures.PLAN_BENEFIT_ROWS.every((row) => fixtures.PLAN_ORDER.every((id) => Boolean(row.values[id]))))
  assert.equal(fixtures.PLAN_BENEFIT_ROWS.find((row) => row.id === 'benefit-points')?.values.team, '2,600 点 / 月')
  assert.equal(fixtures.MEMBERSHIP_BENEFIT_HIGHLIGHTS.length, 4)
  assert.deepEqual(fixtures.MEMBERSHIP_BENEFIT_HIGHLIGHTS.map((item) => item.title), ['创作额度', '专业工具', '素材与空间', '服务支持'])

  assert.equal(fixtures.MEMBERSHIP_BALANCE_SAMPLE.totalAvailablePoints, 1600)
  assert.equal(fixtures.MEMBERSHIP_BALANCE_SAMPLE.totalAvailablePoints, fixtures.MEMBERSHIP_BALANCE_SAMPLE.periodPoints + fixtures.MEMBERSHIP_BALANCE_SAMPLE.permanentPoints)
  assert.ok(fixtures.MEMBERSHIP_BALANCE_SAMPLE.spaceLabel.includes('虚构'))

  assert.deepEqual(fixtures.RECHARGE_PACKS.map((pack) => [pack.id, pack.points, pack.bonusPoints, pack.price]), [
    ['pack-light', 100, 0, 9],
    ['pack-standard', 500, 30, 39],
    ['pack-pro', 1200, 120, 89],
  ])
  assert.equal(fixtures.rechargePackById('pack-standard')?.tag, '人气示例')
  assert.equal(fixtures.rechargePackById('missing'), undefined)
  assert.deepEqual(fixtures.createInitialSwitchPreview(), { planId: 'pro', billingCycle: 'monthly' })
  assert.ok(fixtures.UI_MEMBERSHIP_DESCRIPTION.includes('不接入真实支付'))
})

test('U13 会员样例克隆函数每次返回独立深拷贝，不污染模块常量', () => {
  const plans = fixtures.clonePlans()
  assert.notEqual(plans, fixtures.MEMBERSHIP_PLANS)
  assert.notEqual(plans[0], fixtures.MEMBERSHIP_PLANS[0])
  assert.notEqual(plans[0]!.features, fixtures.MEMBERSHIP_PLANS[0]!.features)
  plans[0]!.name = '被修改'
  plans[0]!.features.push('被修改')
  assert.equal(fixtures.MEMBERSHIP_PLANS[0]!.name, '体验版')
  assert.equal(fixtures.MEMBERSHIP_PLANS[0]!.features.includes('被修改'), false)

  const rows = fixtures.cloneBenefitRows()
  assert.notEqual(rows, fixtures.PLAN_BENEFIT_ROWS)
  assert.notEqual(rows[0], fixtures.PLAN_BENEFIT_ROWS[0])
  assert.notEqual(rows[0]!.values, fixtures.PLAN_BENEFIT_ROWS[0]!.values)
  rows[0]!.values.plus = '被修改'
  assert.equal(fixtures.PLAN_BENEFIT_ROWS[0]!.values.plus, '320 点 / 月')

  const packs = fixtures.cloneRechargePacks()
  assert.notEqual(packs, fixtures.RECHARGE_PACKS)
  assert.notEqual(packs[0], fixtures.RECHARGE_PACKS[0])
  packs[0]!.points = 9999
  assert.equal(fixtures.RECHARGE_PACKS[0]!.points, 100)
})

/* -------------------------------------------------------------------------- */
/* 价格、差异与状态机                                                            */
/* -------------------------------------------------------------------------- */

test('U13 会员价格格式化、月/年价、折合月价、年付节省与权益点数按方案计算', () => {
  assert.equal(model.formatPriceAmount(0), '0')
  assert.equal(model.formatPriceAmount(39), '39')
  assert.equal(model.formatPriceAmount(99.0), '99')
  assert.equal(model.formatPriceAmount(74.9), '74.9')
  assert.equal(model.formatPriceAmount(2699), '2,699')
  assert.equal(model.formatPriceAmount(-5), '0')
  assert.equal(model.formatPriceAmount(Number.NaN), '0')
  assert.equal(model.formatCurrency(39), '¥39')
  assert.equal(model.formatCurrency(29.9), '¥29.9')
  assert.equal(model.formatPointsCount(2600), '2,600')
  assert.equal(model.formatPointsCount(0), '0')
  assert.equal(model.billingCycleLabel('monthly'), '月付')
  assert.equal(model.billingCycleLabel('yearly'), '年付')
  assert.deepEqual(fixtures.PLAN_ORDER, ['starter', 'plus', 'pro', 'team'])
  assert.equal(model.planRank('starter'), 0)
  assert.equal(model.planRank('team'), 3)

  const starter = fixtures.planById('starter')
  const plus = fixtures.planById('plus')
  const pro = fixtures.planById('pro')
  const team = fixtures.planById('team')
  assert.equal(model.planPriceForCycle(plus, 'monthly'), 39)
  assert.equal(model.planPriceForCycle(plus, 'yearly'), 359)
  assert.equal(model.planPriceLabel(plus, 'monthly'), '¥39 / 月')
  assert.equal(model.planPriceLabel(plus, 'yearly'), '¥359 / 年')
  assert.equal(model.planPriceLabel(starter, 'yearly'), '¥0 / 年')

  assert.equal(model.planMonthlyEquivalent(plus, 'monthly'), 39)
  assert.equal(model.planMonthlyEquivalent(plus, 'yearly'), 29.9)
  assert.equal(model.planMonthlyEquivalent(pro, 'yearly'), 74.9)
  assert.equal(model.planMonthlyEquivalent(team, 'yearly'), 224.9)
  assert.equal(model.planMonthlyEquivalent(starter, 'yearly'), 0)

  assert.equal(model.planYearlySavings(plus), 109)
  assert.equal(model.planYearlySavings(pro), 289)
  assert.equal(model.planYearlySavings(team), 889)
  assert.equal(model.planYearlySavings(starter), 0)

  assert.equal(model.planPriceFootnote(starter, 'monthly'), '基础功能免费示例 · 无需付款方式')
  assert.equal(model.planPriceFootnote(starter, 'yearly'), '基础功能免费示例 · 无需付款方式')
  assert.equal(model.planPriceFootnote(plus, 'monthly'), '按月计费示例 · 可随时预览切换')
  assert.equal(model.planPriceFootnote(plus, 'yearly'), '折合 ¥29.9 / 月 · 年付立省 ¥109（示例）')
  assert.equal(model.planPriceFootnote(pro, 'yearly'), '折合 ¥74.9 / 月 · 年付立省 ¥289（示例）')
  assert.equal(model.planPriceFootnote(team, 'yearly'), '折合 ¥224.9 / 月 · 年付立省 ¥889（示例）')
  assert.equal(model.planPointsLabel(team), '每月 2,600 示例积分')
  assert.equal(model.planPointsLabel(plus), '每月 320 示例积分')

  const plusToPro = model.comparePlans('plus', 'pro')
  assert.equal(plusToPro.pointsDelta, 480)
  assert.equal(plusToPro.added.length, 6)
  assert.equal(plusToPro.removed.length, 5)
  assert.ok(plusToPro.added.includes('高清导出与专业模板示例'))
  assert.ok(plusToPro.removed.includes('每月 320 示例积分（本期优先抵扣）'))
  assert.deepEqual(model.comparePlans('pro', 'pro'), { added: [], removed: [], pointsDelta: 0 })

  assert.equal(model.switchKind('plus', 'plus', 'monthly', 'monthly'), 'none')
  assert.equal(model.switchKind('plus', 'plus', 'monthly', 'yearly'), 'cycle')
  assert.equal(model.switchKind('plus', 'pro', 'monthly', 'monthly'), 'upgrade')
  assert.equal(model.switchKind('pro', 'plus', 'monthly', 'monthly'), 'downgrade')
  assert.equal(model.switchKind('plus', 'pro', 'monthly', 'yearly'), 'upgrade')
  assert.equal(model.switchKindLabel('upgrade'), '升级方案')
  assert.equal(model.switchKindLabel('downgrade'), '降低方案')
  assert.equal(model.switchKindLabel('cycle'), '调整计费周期')
  assert.equal(model.switchKindLabel('change'), '切换方案')
  assert.equal(model.switchKindLabel('none'), '保持当前方案')
})

test('U13 会员初始状态与切换预览：默认选中专业版月付，当前为进阶版月付', () => {
  const state = model.createInitialMembershipState()
  assert.deepEqual(state, {
    currentPlanId: 'plus',
    currentCycle: 'monthly',
    selectedPlanId: 'pro',
    previewCycle: 'monthly',
    confirmOpen: false,
    lastSwitchPreview: null,
    selectedPackId: null,
    refreshCount: 0,
  })
  assert.equal(model.isPlanSwitchable(state), true)

  const preview = model.buildSwitchPreview(state)
  assert.equal(preview.kind, 'upgrade')
  assert.equal(preview.kindLabel, '升级方案')
  assert.equal(preview.fromPlan.name, '进阶版')
  assert.equal(preview.toPlan.name, '专业版')
  assert.equal(preview.fromCycle, 'monthly')
  assert.equal(preview.toCycle, 'monthly')
  assert.equal(preview.fromPriceLabel, '¥39 / 月')
  assert.equal(preview.toPriceLabel, '¥99 / 月')
  assert.equal(preview.fromPointsLabel, '每月 320 示例积分')
  assert.equal(preview.toPointsLabel, '每月 800 示例积分')
  assert.equal(preview.pointsDelta, 480)
  assert.deepEqual(preview.addedFeatures, [...fixtures.planById('pro').features])
  assert.deepEqual(preview.removedFeatures, [])
  assert.ok(preview.effectiveNote.includes('不创建真实订单'))

  const yearly = model.buildSwitchPreview(apply(state, { type: 'set-billing-cycle', cycle: 'yearly' }))
  assert.equal(yearly.kind, 'upgrade')
  assert.equal(yearly.fromPriceLabel, '¥39 / 月')
  assert.equal(yearly.toPriceLabel, '¥899 / 年')
  assert.equal(yearly.toCycle, 'yearly')

  const cycleOnly = model.buildSwitchPreview({ ...state, selectedPlanId: 'plus', previewCycle: 'yearly' })
  assert.equal(cycleOnly.kind, 'cycle')
  assert.deepEqual(cycleOnly.addedFeatures, [])
  assert.deepEqual(cycleOnly.removedFeatures, [])
  assert.equal(cycleOnly.pointsDelta, 0)
  assert.equal(cycleOnly.fromPriceLabel, '¥39 / 月')
  assert.equal(cycleOnly.toPriceLabel, '¥359 / 年')

  const downgrade = model.buildSwitchPreview({ ...state, selectedPlanId: 'starter' })
  assert.equal(downgrade.kind, 'downgrade')
  assert.equal(downgrade.kindLabel, '降低方案')
  assert.deepEqual(downgrade.addedFeatures, [])
  assert.deepEqual(downgrade.removedFeatures, [...fixtures.planById('plus').features])
  assert.equal(downgrade.pointsDelta, 50 - 320)
  assert.equal(downgrade.toPriceLabel, '¥0 / 月')
})

test('U13 会员方案卡片按钮文案：当前方案、已选中预览、升级、切换与计费周期', () => {
  const state = model.createInitialMembershipState()
  assert.equal(model.planCtaLabel(state, 'starter'), '切换到此方案')
  assert.equal(model.planCtaLabel(state, 'plus'), '当前示例方案')
  assert.equal(model.planCtaLabel(state, 'pro'), '已选中 · 查看下方确认')
  assert.equal(model.planCtaLabel(state, 'team'), '升级到此方案')

  const yearly = apply(state, { type: 'set-billing-cycle', cycle: 'yearly' })
  assert.equal(model.planCtaLabel(yearly, 'plus'), '切换计费周期')
  assert.equal(model.planCtaLabel(yearly, 'starter'), '切换到此方案')
  assert.equal(model.planCtaLabel(yearly, 'pro'), '已选中 · 查看下方确认')
  assert.equal(model.planCtaLabel(yearly, 'team'), '升级到此方案')

  const plusSelectedYearly = apply(yearly, { type: 'select-plan', planId: 'plus' })
  assert.equal(model.planCtaLabel(plusSelectedYearly, 'plus'), '已选中 · 查看下方确认')
  assert.equal(model.isPlanSwitchable(plusSelectedYearly), true)

  const confirmedProYearly = apply(
    yearly,
    { type: 'open-confirm' },
    { type: 'confirm-switch' },
  )
  assert.equal(confirmedProYearly.currentPlanId, 'pro')
  assert.equal(confirmedProYearly.currentCycle, 'yearly')
  assert.equal(model.planCtaLabel(confirmedProYearly, 'pro'), '当前示例方案')
  assert.equal(model.planCtaLabel(confirmedProYearly, 'plus'), '切换到此方案')
  assert.equal(model.planCtaLabel(confirmedProYearly, 'team'), '升级到此方案')
  assert.equal(model.isPlanSwitchable(confirmedProYearly), false)
})

test('U13 会员 reducer：月付/年付与选中方案、二次确认门禁、确认结果、重置与积分包高亮', () => {
  const initial = model.createInitialMembershipState()
  const snapshot = JSON.stringify(initial)

  let state = apply(initial, { type: 'set-billing-cycle', cycle: 'yearly' })
  assert.equal(state.previewCycle, 'yearly')
  assert.equal(state.currentCycle, 'monthly')
  assert.equal(state.confirmOpen, false)
  state = apply(state, { type: 'select-plan', planId: 'team' })
  assert.equal(state.selectedPlanId, 'team')
  assert.equal(state.currentPlanId, 'plus')
  state = apply(state, { type: 'set-billing-cycle', cycle: 'monthly' }, { type: 'select-plan', planId: 'starter' })
  assert.equal(state.selectedPlanId, 'starter')

  // 确认门禁：未打开确认弹层时 confirm-switch 不生效。
  const guard = apply(state, { type: 'confirm-switch' })
  assert.equal(guard.currentPlanId, 'plus')
  assert.equal(guard.currentCycle, 'monthly')
  assert.equal(guard.lastSwitchPreview, null)

  // 选中当前方案且周期未变时，不可打开确认弹层。
  const same = apply(state, { type: 'select-plan', planId: 'plus' }, { type: 'open-confirm' })
  assert.equal(model.isPlanSwitchable(same), false)
  assert.equal(same.confirmOpen, false)

  // 正常预览 → 打开确认 → 关闭 → 再打开 → 确认仅更新当前页示例。
  let confirming = apply(state, { type: 'select-plan', planId: 'pro' }, { type: 'set-billing-cycle', cycle: 'yearly' }, { type: 'open-confirm' })
  assert.equal(confirming.confirmOpen, true)
  assert.equal(model.isPlanSwitchable(confirming), true)
  confirming = apply(confirming, { type: 'close-confirm' })
  assert.equal(confirming.confirmOpen, false)
  assert.equal(confirming.currentPlanId, 'plus')
  confirming = apply(confirming, { type: 'open-confirm' }, { type: 'confirm-switch' })
  assert.equal(confirming.confirmOpen, false)
  assert.equal(confirming.currentPlanId, 'pro')
  assert.equal(confirming.currentCycle, 'yearly')
  assert.equal(confirming.selectedPlanId, 'pro')
  assert.equal(confirming.previewCycle, 'yearly')
  assert.deepEqual(confirming.lastSwitchPreview, { planId: 'pro', billingCycle: 'yearly' })
  assert.equal(model.isPlanSwitchable(confirming), false)

  // 确认后再切换计费周期：出现同方案周期变更预览，再次确认后记录更新。
  let cycleChange = apply(confirming, { type: 'set-billing-cycle', cycle: 'monthly' })
  assert.equal(model.isPlanSwitchable(cycleChange), true)
  assert.equal(model.buildSwitchPreview(cycleChange).kind, 'cycle')
  cycleChange = apply(cycleChange, { type: 'open-confirm' }, { type: 'confirm-switch' })
  assert.equal(cycleChange.currentCycle, 'monthly')
  assert.deepEqual(cycleChange.lastSwitchPreview, { planId: 'pro', billingCycle: 'monthly' })

  // 恢复当前选择与重置整个示例预览。
  const resetSelection = apply(apply(confirming, { type: 'set-billing-cycle', cycle: 'monthly' }, { type: 'select-plan', planId: 'starter' }), { type: 'reset-selection' })
  assert.equal(resetSelection.selectedPlanId, 'pro')
  assert.equal(resetSelection.previewCycle, 'yearly')
  assert.equal(resetSelection.confirmOpen, false)
  assert.deepEqual(resetSelection.lastSwitchPreview, { planId: 'pro', billingCycle: 'yearly' })

  let other = apply(
    confirming,
    { type: 'refresh-points' },
    { type: 'refresh-points' },
    { type: 'select-recharge-pack', packId: 'pack-standard' },
    { type: 'select-recharge-pack', packId: 'missing-pack' },
  )
  assert.equal(other.refreshCount, 2)
  assert.equal(other.selectedPackId, 'pack-standard', '未知积分包 id 不改变选择')
  other = apply(other, { type: 'reset-preview' })
  assert.deepEqual(other, model.createInitialMembershipState())

  // 原始初始状态不被修改，createInitial 每次返回新对象。
  assert.equal(JSON.stringify(initial), snapshot)
  const fresh = model.createInitialMembershipState()
  assert.notEqual(fresh, initial)
  fresh.refreshCount = 99
  assert.equal(model.createInitialMembershipState().refreshCount, 0)
  const unknown = model.membershipReferenceReducer(state, { type: 'unknown-action' } as never)
  assert.equal(unknown, state)
})

/* -------------------------------------------------------------------------- */
/* SSR                                                                         */
/* -------------------------------------------------------------------------- */

test('U13 会员默认页：余额条、四档方案、价格/权益、切换确认预览、权益对比与积分包', async () => {
  const html = await render()
  assert.ok(html.includes('data-testid="membership-reference-page"'))
  assert.ok(html.includes('mbrref-root'))
  assert.ok(html.includes('会员方案'))
  assert.ok(html.includes('UI 预览'))
  assert.ok(html.includes('虚构方案与权益'))
  assert.ok(html.includes('刷新积分'))
  assert.ok(html.includes('重置示例'))

  assert.ok(html.includes('data-testid="membership-balance-strip"'))
  assert.ok(html.includes('当前空间：个人空间（虚构）'))
  assert.ok(html.includes('可用总积分'))
  assert.ok(html.includes('1,600'))
  assert.ok(html.includes('临时积分'))
  assert.ok(html.includes('320'))
  assert.ok(html.includes('永久积分'))
  assert.ok(html.includes('1,280'))
  assert.ok(html.includes('2026-12-31 23:59 到期'))
  assert.ok(html.includes('快照 2026-12-17 10:00（示例快照）'))

  assert.ok(html.includes('当前示例方案：进阶版 · 月付'))
  assert.ok(html.includes('选择适合的会员方案'))
  assert.ok(html.includes('预览计费周期'))
  assert.ok(html.includes('月付'))
  assert.ok(html.includes('年付'))
  assert.ok(html.includes('更划算'))

  for (const plan of ['starter', 'plus', 'pro', 'team']) {
    assert.ok(html.includes(`data-testid="membership-plan-${plan}"`), `缺少方案卡片 ${plan}`)
  }
  assert.ok(/data-testid="membership-plan-plus"[^>]*data-current="true"/.test(html))
  assert.ok(/data-testid="membership-plan-plus"[^>]*data-selected="false"/.test(html))
  assert.ok(/data-testid="membership-plan-pro"[^>]*data-current="false"/.test(html))
  assert.ok(/data-testid="membership-plan-pro"[^>]*data-selected="true"/.test(html))
  assert.ok(html.includes('体验版'))
  assert.ok(html.includes('进阶版'))
  assert.ok(html.includes('专业版'))
  assert.ok(html.includes('团队版'))
  assert.ok(html.includes('推荐示例'))
  assert.ok(html.includes('均衡之选'))
  assert.ok(html.includes('高频创作推荐'))
  assert.ok(html.includes('小团队协作'))
  assert.ok(html.includes('当前方案（示例）'))
  assert.ok(html.includes('已选中预览'))
  assert.ok(html.includes('¥0'))
  assert.ok(html.includes('¥39'))
  assert.ok(html.includes('¥99'))
  assert.ok(html.includes('¥299'))
  assert.ok(html.includes('基础功能免费示例 · 无需付款方式'))
  assert.ok(html.includes('按月计费示例 · 可随时预览切换'))
  assert.ok(html.includes('每月 320 示例积分'))
  assert.ok(html.includes('每月 800 示例积分'))
  assert.ok(html.includes('每月 2,600 示例积分'))
  assert.ok(html.includes('当前示例方案'))
  assert.ok(html.includes('已选中 · 查看下方确认'))
  assert.ok(html.includes('升级到此方案'))
  assert.ok(html.includes('切换到此方案'))

  assert.ok(html.includes('data-testid="membership-confirm-preview"'))
  assert.ok(html.includes('切换确认预览'))
  assert.ok(html.includes('升级方案 · 尚未生效'))
  assert.ok(html.includes('当前示例方案'))
  assert.ok(html.includes('目标预览方案'))
  assert.ok(html.includes('¥39 / 月'))
  assert.ok(html.includes('¥99 / 月'))
  assert.ok(html.includes('将新增 / 提升的权益'))
  assert.ok(html.includes('专属风格配置示例'))
  assert.ok(html.includes('高清导出与专业模板示例'))
  assert.ok(html.includes('每月示例积分 +480 点'))
  assert.ok(html.includes('不会移除当前方案已包含的示例权益'))
  assert.ok(html.includes('恢复当前方案'))
  assert.ok(html.includes('确认切换预览'))
  assert.equal(html.includes('data-testid="membership-confirm-modal"'), false)
  assert.equal(html.includes('data-testid="membership-switch-result"'), false)
  assert.equal(html.includes('data-testid="membership-hint-banner"'), false)

  assert.ok(html.includes('会员权益'))
  assert.ok(html.includes('权益对比示例'))
  for (const title of ['创作额度', '专业工具', '素材与空间', '服务支持']) {
    assert.ok(html.includes(title), `缺少权益分组 ${title}`)
  }
  assert.ok(html.includes('会员方案权益对比表'))
  for (const row of ['每月积分额度', '创作能力', '素材空间', '同时使用设备', '服务支持']) {
    assert.ok(html.includes(row), `缺少权益对比行 ${row}`)
  }
  assert.ok(html.includes('50 点 / 月'))
  assert.ok(html.includes('320 点 / 月'))
  assert.ok(html.includes('800 点 / 月'))
  assert.ok(html.includes('2,600 点 / 月'))
  assert.ok(html.includes('200 GB'))
  assert.ok(html.includes('当前示例'))
  assert.ok(html.includes('预览选中'))
  assert.ok(html.includes('class="is-current"'))
  assert.ok(html.includes('class="is-selected"'))

  assert.ok(html.includes('积分充值与加购'))
  assert.ok(html.includes('轻量积分包'))
  assert.ok(html.includes('标准积分包'))
  assert.ok(html.includes('专业积分包'))
  assert.ok(html.includes('1,200'))
  assert.ok(html.includes('另赠 30 积分（示例）'))
  assert.ok(html.includes('另赠 120 积分（示例）'))
  assert.ok(html.includes('人气示例'))
  assert.ok(html.includes('选择此积分包'))
  assert.ok(html.includes('不加载嵌入页面、二维码、外链或支付通道'))
  assert.ok(html.includes('生成、上传、导出与历史均为界面演示'))

  // 不渲染任何真实支付 / 嵌入页 / 图片 / 表单 / 外链元素。
  for (const tag of ['<iframe', '<form', '<input', '<a ', '<img', '<script', '<video', '<button type="submit"']) {
    assert.equal(html.includes(tag), false, `默认页不得渲染 ${tag}`)
  }
})

test('U13 会员年付预览与降级预览：价格脚注、折合月价与降级差异列表', async () => {
  const yearly = await render(initialWith({ type: 'set-billing-cycle', cycle: 'yearly' }))
  assert.ok(yearly.includes('aria-pressed="true"'))
  assert.ok(yearly.includes('¥359'))
  assert.ok(yearly.includes('¥899'))
  assert.ok(yearly.includes('¥2,699'))
  assert.ok(yearly.includes('/ 年'))
  assert.ok(yearly.includes('折合 ¥29.9 / 月 · 年付立省 ¥109（示例）'))
  assert.ok(yearly.includes('折合 ¥74.9 / 月 · 年付立省 ¥289（示例）'))
  assert.ok(yearly.includes('折合 ¥224.9 / 月 · 年付立省 ¥889（示例）'))
  assert.ok(yearly.includes('¥39 / 月'))
  assert.ok(yearly.includes('¥899 / 年'))
  assert.ok(yearly.includes('切换计费周期'))

  const downgrade = await render(initialWith({ type: 'select-plan', planId: 'starter' }, { type: 'set-billing-cycle', cycle: 'yearly' }))
  assert.ok(downgrade.includes('降低方案 · 尚未生效'))
  assert.ok(downgrade.includes('目标预览方案'))
  assert.ok(downgrade.includes('¥0 / 年'))
  assert.ok(downgrade.includes('目标方案不包含新增或提升的示例权益'))
  assert.ok(downgrade.includes('切换后不再包含以下当前示例权益'))
  assert.ok(downgrade.includes('每月 320 示例积分（本期优先抵扣）'))
  assert.ok(downgrade.includes('每月示例积分 -270 点'))
  assert.ok(downgrade.includes('已选中 · 查看下方确认'))
  assert.ok(downgrade.includes('¥0 / 年'))

  const downgradeCurrent = await render(initialWith({ type: 'select-plan', planId: 'starter' }))
  assert.ok(downgradeCurrent.includes('切换后不再包含以下当前示例权益'))
  assert.ok(downgradeCurrent.includes('每月 320 示例积分（本期优先抵扣）'))
  assert.ok(downgradeCurrent.includes('每月示例积分 -270 点'))
  assert.equal(downgradeCurrent.includes('升级方案 · 尚未生效'), false)

  const starterAsCurrent = await render(initialWith({ type: 'set-billing-cycle', cycle: 'yearly' }, { type: 'select-plan', planId: 'plus' }))
  assert.ok(starterAsCurrent.includes('调整计费周期 · 尚未生效'))
  assert.ok(starterAsCurrent.includes('方案主权益条目保持不变，仅计费周期与展示价格变化（示例）'))
  assert.ok(starterAsCurrent.includes('不会移除当前方案已包含的示例权益'))
  assert.ok(starterAsCurrent.includes('¥39 / 月'))
  assert.ok(starterAsCurrent.includes('¥359 / 年'))
})

test('U13 会员切换确认弹层：打开态 dialog、二次核对摘要、预览警示与取消/重置/确认按钮', async () => {
  const state = apply(initialWith({ type: 'set-billing-cycle', cycle: 'yearly' }), { type: 'open-confirm' })
  assert.equal(state.confirmOpen, true)
  const html = await render(state)
  assert.ok(html.includes('data-testid="membership-confirm-modal"'))
  assert.ok(html.includes('role="dialog"'))
  assert.ok(html.includes('aria-modal="true"'))
  assert.ok(html.includes('aria-labelledby="mbrref-confirm-title"'))
  assert.ok(html.includes('确认切换会员方案（预览）'))
  assert.ok(html.includes('请再次核对目标方案与计费周期'))
  assert.ok(html.includes('当前方案'))
  assert.ok(html.includes('目标方案'))
  assert.ok(html.includes('进阶版 · 月付'))
  assert.ok(html.includes('专业版 · 年付'))
  assert.ok(html.includes('预览价格（示例）'))
  assert.ok(html.includes('¥899 / 年'))
  assert.ok(html.includes('每月积分（示例）'))
  assert.ok(html.includes('每月 800 示例积分'))
  assert.ok(html.includes('不会发起真实支付、扣款或自动续费'))
  assert.ok(html.includes('不会创建真实订单、二维码或变更真实会员权益'))
  assert.ok(html.includes('data-testid="membership-confirm-submit"'))
  assert.ok(html.includes('确认切换（仅预览）'))
  assert.ok(html.includes('取消'))
  assert.ok(html.includes('aria-label="关闭确认弹层"'))
  assert.ok(html.includes('data-testid="membership-confirm-preview"'), '弹层打开时底层预览仍在')

  // 恢复当前方案后没有可切换项：不渲染确认预览，也不渲染弹层。
  const restored = await render(apply(initialWith({ type: 'open-confirm' }), { type: 'reset-selection' }))
  assert.equal(restored.includes('data-testid="membership-confirm-preview"'), false)
  assert.equal(restored.includes('data-testid="membership-confirm-modal"'), false)
  assert.ok(restored.includes('data-testid="membership-hint-banner"'))
  assert.ok(restored.includes('当前已是所选示例方案'))
  assert.ok(restored.includes('选择其他方案或切换预览计费周期'))
  assert.ok(restored.includes('当前示例方案：进阶版 · 月付'))
})

test('U13 会员确认后的预览结果、积分包选中态与刷新/重置入口均只在内存中呈现', async () => {
  const confirmed = apply(
    initialWith({ type: 'select-plan', planId: 'team' }, { type: 'set-billing-cycle', cycle: 'yearly' }, { type: 'open-confirm' }),
    { type: 'confirm-switch' },
  )
  const html = await render(confirmed)
  assert.ok(html.includes('data-testid="membership-switch-result"'))
  assert.ok(html.includes('切换预览已生成（仅本页示例）'))
  assert.ok(html.includes('当前示例方案已更新为「团队版 ·'))
  assert.ok(html.includes('未创建订单、未发起支付或扣费，也未改动真实权益'))
  assert.ok(html.includes('恢复初始示例'))
  assert.ok(html.includes('当前示例方案：团队版 · 年付'))
  assert.ok(/data-testid="membership-plan-team"[^>]*data-current="true"/.test(html))
  assert.ok(/data-testid="membership-plan-team"[^>]*data-selected="true"/.test(html))
  assert.equal(html.includes('data-testid="membership-confirm-preview"'), false)
  assert.equal(html.includes('data-testid="membership-confirm-modal"'), false)

  const selectedPack = apply(confirmed, { type: 'select-recharge-pack', packId: 'pack-standard' }, { type: 'refresh-points' }, { type: 'refresh-points' }, { type: 'refresh-points' })
  const packHtml = await render(selectedPack)
  assert.ok(/data-testid="membership-pack-pack-standard"[^>]*data-selected="true"/.test(packHtml))
  assert.ok(/data-testid="membership-pack-pack-light"[^>]*data-selected="false"/.test(packHtml))
  assert.ok(packHtml.includes('已选 · 仅示例'))
  assert.ok(packHtml.includes('data-testid="membership-refresh-count"'))
  assert.ok(packHtml.includes('预览刷新 ×3'))

  // 提示条仅在交互后出现，默认 SSR 不渲染。
  assert.equal(html.includes('data-testid="membership-page-notice"'), false)
  assert.equal(packHtml.includes('data-testid="membership-page-notice"'), false)

  const reset = await render(apply(selectedPack, { type: 'reset-preview' }))
  assert.ok(reset.includes('当前示例方案：进阶版 · 月付'))
  assert.equal(reset.includes('data-testid="membership-switch-result"'), false)
  assert.equal(reset.includes('data-testid="membership-refresh-count"'), false)
  assert.equal(reset.includes('已选 · 仅示例'), false)
  assert.ok(reset.includes('data-testid="membership-confirm-preview"'))
})

test('U13 会员源码保留方案、权益、切换确认与原版余额/充值说明标签，无未实现占位', () => {
  const combined = [...featureFiles('.ts'), ...featureFiles('.tsx')].map((file) => read(file)).join('\n')
  for (const label of [
    '会员方案',
    '刷新积分',
    '当前空间',
    '可用总积分',
    '临时积分',
    '永久积分',
    '月付',
    '年付',
    '当前方案（示例）',
    '切换确认预览',
    '确认切换会员方案（预览）',
    '确认切换（仅预览）',
    '会员权益',
    '每月积分额度',
    '创作能力',
    '素材空间',
    '同时使用设备',
    '服务支持',
    '积分充值与加购',
    '积分包',
    '不会发起真实支付',
  ]) {
    assert.ok(combined.includes(label), `源码应包含方案/权益/确认/原版标签：${label}`)
  }
  assert.equal(/TODO|FIXME|即将上线|敬请期待|后续实现/.test(combined), false)
})

