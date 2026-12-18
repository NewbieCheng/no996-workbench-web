import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'esbuild'
import * as shared from '../../../src/local/ui-reference/index.ts'
import * as hub from '../../../src/features/product-hub/model.ts'

/* -------------------------------------------------------------------------- */
/* 辅助：源码读取、原则检查、SSR 打包                                            */
/* -------------------------------------------------------------------------- */

const ROOT = process.cwd()
const FEATURE_DIR = 'src/features/product-hub'

function read(relative: string): string {
  return readFileSync(join(ROOT, relative), 'utf8')
}

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
}

function importSpecifiers(source: string): string[] {
  const cleaned = stripComments(source)
  return [
    ...cleaned.matchAll(/(?:from|import)\s*['"]([^'"]+)['"]/g),
  ].map((match) => match[1]!)
}

function apply(
  state: hub.ProductHubState,
  ...actions: hub.HubAction[]
): hub.ProductHubState {
  return actions.reduce((current, action) => hub.hubReducer(current, action), state)
}

function snapshotOfShared(): unknown {
  return structuredClone({
    demoProduct: shared.demoProduct,
    missingMaterialsProduct: shared.missingMaterialsProduct,
    demoCognition: shared.demoCognition,
    missingMaterialsCognition: shared.missingMaterialsCognition,
    demoDocs: shared.demoDocs,
  })
}

let bundlePromise: Promise<Record<string, any>> | null = null

async function loadBundle(): Promise<Record<string, any>> {
  if (!bundlePromise) {
    bundlePromise = (async () => {
      const entry = [
        "import { createElement } from 'react'",
        "import { renderToStaticMarkup } from 'react-dom/server'",
        "import ProductHubPage from './src/features/product-hub/ProductHubPage.tsx'",
        'export { createElement, renderToStaticMarkup, ProductHubPage }',
      ].join('\n')
      const result = await build({
        stdin: {
          contents: entry,
          resolveDir: ROOT,
          loader: 'tsx',
          sourcefile: 'product-hub-render-entry.tsx',
        },
        bundle: true,
        format: 'cjs',
        platform: 'node',
        target: 'node22',
        jsx: 'automatic',
        write: false,
        outfile: 'product-hub-render.cjs',
        loader: { '.css': 'empty' },
        define: { 'process.env.NODE_ENV': '"production"' },
        logLevel: 'silent',
      })
      const outfile = join(tmpdir(), `dsh-product-hub-render-${process.pid}-${Date.now()}.cjs`)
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

async function render(
  state?: hub.ProductHubState,
  extraProps: Record<string, unknown> = {},
): Promise<string> {
  const mod = await loadBundle()
  const props: Record<string, unknown> = { ...extraProps }
  if (state) props.initialState = state
  return mod.renderToStaticMarkup(mod.createElement(mod.ProductHubPage, props)) as string
}

function assertIncludes(haystack: string, needles: readonly string[], label = 'html'): void {
  for (const needle of needles) {
    assert.ok(haystack.includes(needle), `${label} 应包含「${needle}」`)
  }
}

/* -------------------------------------------------------------------------- */
/* 静态边界：只改本地内存状态，不调用真实服务、网络、存储、文件或下载             */
/* -------------------------------------------------------------------------- */

test('U1 源文件只依赖共享只读样例与本目录，不引用任何旧服务或真实运行时', () => {
  const pageSource = read(`${FEATURE_DIR}/ProductHubPage.tsx`)
  const modelSource = read(`${FEATURE_DIR}/model.ts`)

  const pageImports = importSpecifiers(pageSource)
  assert.deepEqual(
    [...new Set(pageImports)].sort(),
    [
      '../../local/ui-reference/index.ts',
      './model.ts',
      './product-hub.css',
      'lucide-react',
      'react',
    ].sort(),
  )
  assert.deepEqual(importSpecifiers(modelSource), ['../../local/ui-reference/index.ts'])

  const combined = stripComments(`${pageSource}\n${modelSource}`)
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
    ['execCommand', /\bexecCommand\b/],
    ['window.confirm', /\bwindow\.confirm\b/],
    ['window.open', /\bwindow\.open\b/],
    ['dangerouslySetInnerHTML', /\bdangerouslySetInnerHTML\b/],
    ['innerHTML', /\binnerHTML\b/],
    ['eval', /\beval\s*\(/],
    ['new Function', /\bnew Function\b/],
    ['file input', /type\s*=\s*['"{]?file\b/],
    ['Blob', /\bnew Blob\s*\(/],
    ['download attribute', /\bdownload\s*=/],
    ['old services path', /(?:@\/services|src\/services|@\/api|src\/api|services\/product-hub)/],
    ['old auth/agent', /(?:@\/auth|@\/agent|features\/home|workbench-tasks|AuthProvider)/],
  ]
  for (const [name, pattern] of forbidden) {
    assert.equal(pattern.test(combined), false, `不得使用 ${name}`)
  }

  // model.ts 必须是纯函数模块：无 React、无 DOM/定时器、无随机/时钟依赖。
  const modelCode = stripComments(modelSource)
  assert.equal(
    /\b(?:window|document|navigator)\.|\b(?:setTimeout|setInterval|requestAnimationFrame)\s*\(/.test(modelCode),
    false,
  )
  assert.equal(/\b(?:react|lucide-react)\b/.test(modelCode), false)
  assert.equal(/\b(?:new Date|Date\.now|Math\.random)\b/.test(modelCode), false)

  // 组件只用可选 props：默认导出且无必填参数；startTransition 等不需要。
  assert.ok(pageSource.includes('export default function ProductHubPage({ onNotice, initialState }: ProductHubPageProps = {})'))
  assert.ok(pageSource.includes('onNotice(state.notice)'))
})

test('U1 样式仅作用于 .ph-root 并复用本仓主题令牌，无外部资源', () => {
  const css = read(`${FEATURE_DIR}/product-hub.css`)
  const cleaned = css.replace(/\/\*[\s\S]*?\*\//g, '')

  for (const token of [
    'var(--foreground)',
    'var(--background)',
    'var(--card)',
    'var(--primary)',
    'var(--primary-foreground)',
    'var(--muted)',
    'var(--muted-foreground)',
    'var(--border)',
    'var(--destructive)',
    'var(--ring)',
  ]) {
    assert.ok(cleaned.includes(token), `CSS 应复用令牌 ${token}`)
  }
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(cleaned), false, '不得写死十六进制颜色')
  assert.equal(/@import\b/.test(cleaned), false)
  assert.equal(/\burl\s*\(/.test(cleaned), false)
  assert.equal(/!important/.test(cleaned), false)
  assert.ok(cleaned.includes('container-type: inline-size'))
  assert.ok(cleaned.includes('@container'))
  assert.ok(cleaned.includes('@media'))
  assert.ok(cleaned.includes('prefers-reduced-motion'))
  assert.ok(cleaned.includes(':focus-visible'))

  // 去掉 @keyframes 与 @media/@container 外壳后，每条选择器都必须以 .ph-root 开头。
  let src = cleaned.replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
  src = src.replace(/@(?:media|container)[^{]+\{/g, '')
  const unscoped: string[] = []
  for (const match of src.matchAll(/([^{}]+)\{/g)) {
    const selectors = match[1]!.trim()
    if (!selectors || selectors.startsWith('@')) continue
    for (const part of selectors.split(',')) {
      const selector = part.trim()
      if (selector && !selector.startsWith('.ph-root')) unscoped.push(selector)
    }
  }
  assert.deepEqual(unscoped, [])
})

test('U1 测试输入与共享只读样例保持隔离（初始状态不保留共享数组引用）', () => {
  const before = snapshotOfShared()
  const initial = hub.createInitialHubState()
  assert.equal(initial.items.length, 2)
  assert.equal(initial.selectedId, shared.DEMO_PRODUCT_ID)
  assert.equal(initial.tab, 'info')
  assert.equal(initial.docTab, 'product-master-doc')
  assert.equal(initial.saveState, 'idle')
  assert.equal(initial.notice, null)
  assert.equal(initial.analyzing, false)

  const demo = initial.items[0]!
  const missing = initial.items[1]!
  assert.equal(demo.product.name, shared.demoProduct.name)
  assert.equal(demo.product.materials.length, shared.demoProduct.materials.length)
  assert.equal(demo.cognition.status, 'confirmed')
  assert.deepEqual(Object.keys(demo.docs), [...hub.DOC_IDS])
  assert.equal(demo.docs['product-master-doc']?.status, 'confirmed')
  assert.deepEqual(demo.history, {})
  assert.equal(missing.product.id, shared.MISSING_MATERIALS_PRODUCT_ID)
  assert.equal(missing.cognition.status, 'not-generated')
  assert.deepEqual(missing.docs, {})
  assert.deepEqual(missing.history, {})

  // 初始状态两次生成完全一致（确定性；无时间/随机）。
  assert.deepEqual(hub.createInitialHubState(), initial)

  // 修改页内副本不会影响任何共享只读样例。
  demo.product.name = '被改名的示例'
  demo.product.materials[0]!.label = '被改写的资料'
  demo.product.materials[0]!.content = '被改写的内容'
  demo.product.targetUsers += '\n新增用户'
  demo.cognition.keywords.push('被改写的关键词')
  demo.cognition.summary = '被改写的摘要'
  demo.docs['product-master-doc']!.sections[0]!.paragraphs[0] = '被改写的正文'
  demo.docs['product-master-doc']!.sections[0]!.paragraphs.push('新增段落')
  demo.docs['product-master-doc']!.title = '被改写的标题'
  assert.deepEqual(snapshotOfShared(), before)
})

/* -------------------------------------------------------------------------- */
/* 纯工具与示例生成                                                           */
/* -------------------------------------------------------------------------- */

test('U1 列表、关键词、版本与纯文本文档编排函数按约定工作', () => {
  assert.deepEqual(hub.splitList(' 甲 \n\n 乙\r\n丙  '), ['甲', '乙', '丙'])
  assert.deepEqual(hub.splitList('   \n  '), [])
  assert.deepEqual(hub.splitKeywords(' 清爽，低糖、清爽\n青柠, 0 蔗糖;青柠 '), [
    '清爽',
    '低糖',
    '青柠',
    '0 蔗糖',
  ])
  assert.deepEqual(hub.splitKeywords('  '), [])

  assert.equal(hub.bumpDocVersion('示例版本 v1.2'), '示例版本 v1.3')
  assert.equal(hub.bumpDocVersion('示例版本 v1.9'), '示例版本 v1.10')
  assert.equal(hub.bumpDocVersion('V1.0'), 'V1.1')
  assert.equal(hub.bumpDocVersion('参考样张'), '参考样张 · 修订')
  assert.equal(hub.bumpDocVersion(''), '示例版本 · 修订')

  assert.equal(
    hub.docFileLabel({ id: 'product-master-doc', versionLabel: '示例版本 v1.2' }),
    '产品知识母文档-v1.2.md',
  )
  assert.equal(
    hub.docFileLabel({ id: 'selling-point-card', versionLabel: 'V2.0' }),
    '产品核心卖点确认卡-V2.0.md',
  )
  assert.equal(
    hub.docFileLabel({ id: 'user-insight-card', versionLabel: '参考样张' }),
    '产品用户洞察确认卡-示例版.md',
  )

  for (const doc of shared.demoDocs) {
    const text = hub.serializeDoc(doc)
    assert.ok(text.startsWith(`# ${doc.title}\n`))
    assert.ok(text.includes(`> ${doc.summary}`))
    for (const section of doc.sections) assert.ok(text.includes(`## ${section.heading}`))
    const parsed = hub.parseDocText(text, doc.title)
    assert.equal(parsed.title, doc.title)
    assert.equal(parsed.summary, doc.summary)
    assert.deepEqual(parsed.sections, doc.sections)
  }

  // CRLF、引言/前言段落与 HTML 形状的纯文本都必须按纯文本解析，不丢内容。
  const crlf = hub.parseDocText(
    '前言第一行\r\n前言第二行\r\n\r\n# 自定义标题\r\n> 摘要一\r\n> 摘要二\r\n\r\n## 第一节\r\n段落甲\r\n<script>alert("x")</script>\r\n\r\n## 第二节\r\n段落乙 & <img src=x onerror=bad()>\r\n',
  )
  assert.equal(crlf.title, '自定义标题')
  assert.equal(crlf.summary, '摘要一 摘要二')
  assert.equal(crlf.sections.length, 3)
  assert.equal(crlf.sections[0]!.heading, '正文')
  assert.deepEqual(crlf.sections[0]!.paragraphs, ['前言第一行\n前言第二行'])
  assert.deepEqual(crlf.sections[1]!.paragraphs, ['段落甲\n<script>alert("x")</script>'])
  assert.deepEqual(crlf.sections[2]!.paragraphs, ['段落乙 & <img src=x onerror=bad()>'])

  const empty = hub.parseDocText('   \n\n', '回退标题')
  assert.deepEqual(empty, { title: '回退标题', summary: '', sections: [] })
  const onlyTitle = hub.parseDocText('# 只有标题\n\n> 只有摘要\n', '回退标题')
  assert.deepEqual(onlyTitle, { title: '只有标题', summary: '只有摘要', sections: [] })
})

test('U1 示例认知与示例母文档只基于当前样例生成，并明确保持草稿状态', () => {
  const before = snapshotOfShared()
  const demoHub = hub.toHubProduct(shared.demoProduct)

  const demoCognition = hub.buildSampleCognition(demoHub)
  assert.equal(demoCognition.status, 'draft')
  assert.equal(demoCognition.productId, shared.DEMO_PRODUCT_ID)
  assert.equal(demoCognition.summary, shared.demoCognition.summary)
  assert.deepEqual(demoCognition.keywords, shared.demoCognition.keywords)
  const originalKeywords = [...shared.demoCognition.keywords]
  demoCognition.keywords.push('外部修改')
  assert.deepEqual(shared.demoCognition.keywords, originalKeywords)
  assert.equal(shared.demoCognition.keywords.includes('外部修改'), false)

  const missingHub = hub.toHubProduct(shared.missingMaterialsProduct)
  const missingCognition = hub.buildSampleCognition(missingHub)
  assert.equal(missingCognition.status, 'draft')
  assert.equal(missingCognition.confidence, 'low')
  assert.equal(missingCognition.targetAudience, '（待补充目标用户）')
  assert.equal(missingCognition.positioning, missingHub.tagline)
  assert.ok(missingCognition.keywords.includes('软件 / 工具'))
  assert.equal(missingCognition.summary, shared.missingMaterialsProduct.description)

  const customId = 'local-product-9'
  const custom: hub.HubProduct = {
    ...hub.toHubProduct(shared.missingMaterialsProduct),
    id: customId,
    name: '青柠气泡茶',
    category: '低糖气泡茶饮',
    brand: '青柠',
    tagline: '一口青柠，清清爽爽',
    description: '面向午后与通勤场景的低糖青柠气泡茶。',
    targetUsers: '午后想喝点清爽的上班族\n关注低糖配方的学生',
    sellingPoints: '真实青柠汁\n0 蔗糖 0 脂肪',
    scenarios: '内容创作\n通勤随身',
    tone: '清爽、松弛、真诚',
  }
  const cognition = hub.buildSampleCognition(custom)
  assert.equal(cognition.status, 'draft')
  assert.equal(cognition.confidence, 'medium')
  assert.equal(cognition.summary, custom.description)
  assert.equal(cognition.targetAudience, '午后想喝点清爽的上班族；关注低糖配方的学生')
  assert.equal(cognition.positioning, '一口青柠，清清爽爽')
  assert.deepEqual(cognition.keywords, [
    '青柠',
    '低糖气泡茶饮',
    '内容创作',
    '通勤随身',
    '真实青柠汁',
    '0 蔗糖 0 脂肪',
  ])

  const master = hub.buildSampleDoc('product-master-doc', custom, cognition)
  assert.equal(master.status, 'draft')
  assert.equal(master.productId, customId)
  assert.equal(master.versionLabel, '示例版本 v1.0')
  assert.equal(master.updatedLabel, '示例修订（本地预览）')
  const flat = master.sections.flatMap((section) => section.paragraphs).join('\n')
  assert.ok(flat.includes('午后想喝点清爽的上班族'))
  assert.ok(flat.includes('真实青柠汁'))
  assert.ok(flat.includes('未经过真实模型解析'))
  assert.ok(master.summary.includes('青柠气泡茶'))

  const card = hub.buildSampleDoc('selling-point-card', custom, cognition)
  assert.deepEqual(
    card.sections.map((section) => section.heading),
    ['一句话卖点', '核心卖点与支撑', '适用人群与场景', '表达边界'],
  )
  assert.equal(card.sections[0]!.paragraphs[0], '一口青柠，清清爽爽')
  assert.ok(card.sections[1]!.paragraphs.join('\n').includes('0 蔗糖 0 脂肪'))

  const insight = hub.buildSampleDoc('user-insight-card', custom, cognition)
  assert.deepEqual(
    insight.sections.map((section) => section.heading),
    ['核心人群', '真实时刻与使用场景', '定位与沟通重点', '关键词与内容机会'],
  )
  assert.ok(insight.sections[2]!.paragraphs[0]!.includes('一口青柠，清清爽爽'))

  const rebuilt = hub.buildSampleDoc('product-master-doc', custom, cognition, master)
  assert.equal(rebuilt.versionLabel, '示例版本 v1.1')
  assert.equal(rebuilt.status, 'draft')
  assert.deepEqual(rebuilt.sections, master.sections)
  rebuilt.sections[0]!.paragraphs.push('重建后追加')
  assert.equal(master.sections[0]!.paragraphs.includes('重建后追加'), false)

  // 共享样例产品沿用共享正文（副本），不是凭空改写的另一份数据。
  const demoMaster = hub.buildSampleDoc('product-master-doc', demoHub, demoCognition)
  assert.equal(demoMaster.summary, shared.demoDocById['product-master-doc']!.summary)
  assert.deepEqual(demoMaster.sections, shared.demoDocById['product-master-doc']!.sections)
  demoMaster.sections[0]!.paragraphs.push('页内追加')
  assert.equal(shared.demoDocById['product-master-doc']!.sections[0]!.paragraphs.includes('页内追加'), false)
  assert.deepEqual(snapshotOfShared(), before)
})

/* -------------------------------------------------------------------------- */
/* 纯状态：产品生命周期、字段、重命名、删除与空态                               */
/* -------------------------------------------------------------------------- */

test('U1 新建、切换、编辑字段、重命名与保存状态均可由纯状态验证', () => {
  const initial = hub.createInitialHubState()

  const created = apply(initial, { type: 'create-product' })
  assert.equal(created.items.length, 3)
  assert.equal(created.selectedId, 'local-product-1')
  assert.equal(created.items[0]!.product.id, 'local-product-1')
  assert.equal(created.items[0]!.product.name, '')
  assert.equal(created.items[0]!.cognition.status, 'not-generated')
  assert.deepEqual(created.items[0]!.docs, {})
  assert.equal(created.tab, 'info')
  assert.equal(created.notice?.action, 'create-product')
  assert.ok(created.notice?.text.includes('UI 预览'))
  assert.ok(created.notice?.text.includes('未连接真实服务'))
  assert.ok(created.notice?.text.includes('不会调用模型、上传、写入持久存储或生成真实文件'))
  assert.equal(hub.getSelectedRecord(created)?.product.name, '')
  assert.deepEqual(hub.statusOfRecord(hub.getSelectedRecord(created)!), {
    text: '待补充资料',
    tone: 'empty',
  })

  const second = apply(created, { type: 'create-product' })
  assert.equal(second.selectedId, 'local-product-2')
  assert.equal(second.items.length, 4)

  // 选择其它产品：重置临时交互并给出预览提示。
  const selectedDemo = apply(second, { type: 'select-product', id: shared.DEMO_PRODUCT_ID })
  assert.equal(selectedDemo.selectedId, shared.DEMO_PRODUCT_ID)
  assert.equal(selectedDemo.tab, 'info')
  assert.equal(selectedDemo.notice?.action, 'select-product')
  assert.ok(selectedDemo.notice?.text.includes(shared.demoProduct.name))
  // 点击当前产品不产生多余状态变化。
  assert.equal(
    hub.hubReducer(selectedDemo, { type: 'select-product', id: shared.DEMO_PRODUCT_ID }),
    selectedDemo,
  )
  // 未知 ID 不改变状态。
  assert.equal(
    hub.hubReducer(selectedDemo, { type: 'select-product', id: 'missing-id' }),
    selectedDemo,
  )

  // 字段编辑：进入保存中，带版本的完成事件才转为已更新；旧版本事件被忽略。
  const edited = apply(selectedDemo, {
    type: 'update-product',
    patch: {
      name: 'AI超级助理 · 改',
      category: '低糖气泡饮料',
      brand: '青柚',
      spec: '330ml × 6 罐',
      price: '示例价 6 元 / 罐',
      tagline: '一口青柚，午后轻盈',
      description: '修改后的简介。',
      targetUsers: '目标用户甲\n目标用户乙',
      scenarios: '内容创作\n通勤随身',
      sellingPoints: '真实青柚汁\n0 蔗糖 0 脂肪',
      tone: '清爽、真诚',
      notes: '口述补充要点',
    },
  })
  assert.equal(edited.saveState, 'saving')
  assert.equal(edited.saveVersion, 1)
  assert.equal(
    hub.hubReducer(edited, { type: 'save-finish', version: 0 }),
    edited,
  )
  const saved = hub.hubReducer(edited, { type: 'save-finish', version: 1 })
  assert.equal(saved.saveState, 'saved')
  assert.equal(hub.getSelectedRecord(saved)!.product.spec, '330ml × 6 罐')
  assert.equal(hub.getSelectedRecord(saved)!.product.notes, '口述补充要点')
  // 再次编辑回到保存中并递增版本。
  const editedAgain = apply(saved, { type: 'update-product', patch: { tone: '温和、真诚' } })
  assert.equal(editedAgain.saveState, 'saving')
  assert.equal(editedAgain.saveVersion, 2)
  // 迟到的旧版本完成事件不能把新的保存中状态标成已更新。
  assert.equal(hub.hubReducer(editedAgain, { type: 'save-finish', version: 1 }), editedAgain)
  assert.equal(hub.hubReducer(editedAgain, { type: 'save-finish', version: 2 }).saveState, 'saved')

  // 重命名：空名称报错并保留编辑态；有效名称更新并提示预览。
  const renameStarted = apply(saved, { type: 'rename-start' })
  assert.equal(renameStarted.renaming, true)
  assert.equal(renameStarted.renameDraft, 'AI超级助理 · 改')
  const renameChanged = apply(renameStarted, { type: 'rename-change', value: '   ' })
  const renameRejected = apply(renameChanged, { type: 'rename-save' })
  assert.equal(renameRejected.notice?.kind, 'error')
  assert.ok(renameRejected.notice?.text.includes('产品名称不能为空'))
  assert.equal(renameRejected.renaming, true)
  assert.equal(hub.getSelectedRecord(renameRejected)!.product.name, 'AI超级助理 · 改')
  assert.equal(renameRejected.saveVersion, saved.saveVersion)

  const renamed = apply(
    renameRejected,
    { type: 'rename-change', value: '  AI超级助理 · 新名  ' },
    { type: 'rename-save' },
  )
  assert.equal(renamed.renaming, false)
  assert.equal(hub.getSelectedRecord(renamed)!.product.name, 'AI超级助理 · 新名')
  assert.equal(renamed.notice?.kind, 'preview')
  assert.equal(renamed.notice?.action, 'rename-product')
  assert.equal(renamed.saveState, 'saving')

  const cancelled = apply(
    renamed,
    { type: 'rename-start' },
    { type: 'rename-change', value: '不应保存的名称' },
    { type: 'rename-cancel' },
  )
  assert.equal(cancelled.renaming, false)
  assert.equal(cancelled.renameDraft, '')
  assert.equal(hub.getSelectedRecord(cancelled)!.product.name, 'AI超级助理 · 新名')
})

test('U1 删除确认只影响本地预览列表，删空后回到空态并可重新创建', () => {
  const initial = hub.createInitialHubState()

  const requested = apply(initial, { type: 'request-delete', id: shared.DEMO_PRODUCT_ID })
  assert.equal(requested.deletingId, shared.DEMO_PRODUCT_ID)
  const cancelled = apply(requested, { type: 'cancel-delete' })
  assert.equal(cancelled.deletingId, null)
  assert.equal(cancelled.items.length, 2)
  assert.equal(cancelled.notice?.action, '取消删除产品')
  assert.equal(cancelled.notice?.kind, 'preview')
  assert.ok(cancelled.notice?.text.includes('UI 预览'))

  const deletedDemo = apply(requested, { type: 'confirm-delete' })
  assert.equal(deletedDemo.items.length, 1)
  assert.equal(deletedDemo.selectedId, shared.MISSING_MATERIALS_PRODUCT_ID)
  assert.equal(deletedDemo.deletingId, null)
  assert.equal(deletedDemo.tab, 'info')
  assert.equal(deletedDemo.notice?.action, 'delete-product')
  assert.ok(deletedDemo.notice?.text.includes('切换到「AI超级助理 · 待补资料版」'))
  assert.ok(deletedDemo.notice?.text.includes('不会删除任何真实产品档案'))
  assert.equal(hub.getSelectedRecord(deletedDemo)?.product.id, shared.MISSING_MATERIALS_PRODUCT_ID)

  // 删除非当前选中产品时，当前选择保持不变。
  const deleteOther = apply(initial, {
    type: 'request-delete',
    id: shared.MISSING_MATERIALS_PRODUCT_ID,
  })
  const otherGone = hub.hubReducer(deleteOther, { type: 'confirm-delete' })
  assert.equal(otherGone.items.length, 1)
  assert.equal(otherGone.selectedId, shared.DEMO_PRODUCT_ID)

  const deleteLast = apply(
    deletedDemo,
    { type: 'request-delete', id: shared.MISSING_MATERIALS_PRODUCT_ID },
    { type: 'confirm-delete' },
  )
  assert.deepEqual(deleteLast.items, [])
  assert.equal(deleteLast.selectedId, null)
  assert.equal(hub.getSelectedRecord(deleteLast), null)
  assert.ok(deleteLast.notice?.text.includes('刷新页面可恢复初始样例'))

  const recreated = apply(deleteLast, { type: 'create-product' })
  assert.equal(recreated.items.length, 1)
  assert.equal(recreated.selectedId, 'local-product-1')
  assert.equal(recreated.notice?.action, 'create-product')
  assert.equal(hub.statusOfRecord(hub.getSelectedRecord(recreated)!).text, '待补充资料')
  assert.equal(hub.latestUpdateLabel(hub.getSelectedRecord(recreated)!), '新建草稿')

  // 未请求删除时确认删除为空操作。
  assert.equal(hub.hubReducer(initial, { type: 'confirm-delete' }), initial)
  assert.equal(hub.hubReducer(initial, { type: 'cancel-delete' }), initial)
})

/* -------------------------------------------------------------------------- */
/* 纯状态：资料添加 / 示例解析 / 移除                                          */
/* -------------------------------------------------------------------------- */

test('U1 资料添加面板支持示例文件与粘贴文本，并可移除与查看示例解析', () => {
  const initial = hub.createInitialHubState()

  const opened = apply(initial, { type: 'open-add-panel' })
  assert.equal(opened.addPanelOpen, true)
  assert.equal(opened.addMode, 'sample')
  assert.equal(opened.notice?.kind, 'preview')
  assert.ok(opened.notice?.text.includes('不会打开文件选择器'))

  // 粘贴为空 → 行内错误 + 顶部错误提示，不新增资料。
  const pasteEmpty = apply(
    opened,
    { type: 'set-add-mode', mode: 'paste' },
    { type: 'add-pasted-material' },
  )
  assert.equal(pasteEmpty.materials, undefined)
  assert.equal(hub.getSelectedRecord(pasteEmpty)!.product.materials.length, 3)
  assert.equal(pasteEmpty.addPanelOpen, true)
  assert.ok(pasteEmpty.materialError?.includes('请先输入或粘贴'))
  assert.equal(pasteEmpty.notice?.kind, 'error')
  assert.equal(pasteEmpty.notice?.action, 'paste-material')
  assert.equal(pasteEmpty.saveState, 'idle')

  const pasted = apply(
    pasteEmpty,
    { type: 'set-material-label', value: ' 补充口述资料 ' },
    { type: 'set-material-text', value: '  内容创作饮用，果香更清晰。  ' },
    { type: 'add-pasted-material' },
  )
  const pastedMaterials = hub.getSelectedRecord(pasted)!.product.materials
  assert.equal(pastedMaterials.length, 4)
  assert.deepEqual(pastedMaterials[3], {
    id: 'local-material-1',
    kind: 'text',
    label: '补充口述资料',
    content: '内容创作饮用，果香更清晰。',
    status: 'ready',
  })
  assert.equal(pasted.addPanelOpen, false)
  assert.equal(pasted.materialLabel, '')
  assert.equal(pasted.materialText, '')
  assert.equal(pasted.materialError, null)
  assert.equal(pasted.notice?.action, 'paste-material')
  assert.equal(pasted.saveState, 'saving')
  assert.equal(pasted.nextMaterialId, 2)
  // 未填名称时使用默认示例名。
  const pastedDefaultName = apply(
    opened,
    { type: 'set-add-mode', mode: 'paste' },
    { type: 'set-material-text', value: '只有内容' },
    { type: 'add-pasted-material' },
  )
  assert.equal(
    hub.getSelectedRecord(pastedDefaultName)!.product.materials.at(-1)!.label,
    '粘贴资料（示例）',
  )

  // 选择示例 PDF：先进入待解析占位；查看示例解析后才变为示例已解析并展开文本。
  const addedReport = apply(
    pasted,
    { type: 'open-add-panel' },
    { type: 'add-sample-material', sampleId: 'sample-report' },
  )
  assert.equal(addedReport.addPanelOpen, false)
  const reportId = 'local-material-2'
  const report = hub.getSelectedRecord(addedReport)!.product.materials.find(
    (item) => item.id === reportId,
  )!
  assert.equal(report.kind, 'document')
  assert.equal(report.label, '第三方检测报告（示例）.pdf')
  assert.equal(report.status, 'pending')
  assert.ok(report.content.includes('示例解析摘要'))
  assert.equal(addedReport.notice?.action, 'upload-material')
  assert.ok(addedReport.notice?.text.includes('待解析占位'))

  const parsedPending = apply(addedReport, { type: 'toggle-material-parse', id: reportId })
  const parsedReport = hub.getSelectedRecord(parsedPending)!.product.materials.find(
    (item) => item.id === reportId,
  )!
  assert.equal(parsedReport.status, 'ready')
  assert.equal(parsedPending.expandedMaterialId, reportId)
  assert.equal(parsedPending.notice?.action, 'parse-material')
  assert.ok(parsedPending.notice?.text.includes('模拟解析完成'))
  assert.equal(parsedPending.saveState, 'saving')

  // 再次点击收起；再点击展开；页面只保留一个展开的示例解析结果。
  const collapsed = apply(parsedPending, { type: 'toggle-material-parse', id: reportId })
  assert.equal(collapsed.expandedMaterialId, null)
  assert.equal(collapsed.notice?.action, '收起示例解析')
  assert.equal(collapsed.notice?.kind, 'preview')
  assert.equal(collapsed.saveState, parsedPending.saveState)

  const reopened = apply(collapsed, { type: 'toggle-material-parse', id: reportId })
  assert.equal(reopened.expandedMaterialId, reportId)
  const moved = apply(reopened, { type: 'toggle-material-parse', id: 'material-brief' })
  assert.equal(moved.expandedMaterialId, 'material-brief')
  assert.equal(moved.notice?.action, 'parse-material')
  assert.equal(moved.notice?.kind, 'preview')

  // 移除资料：只改页内列表，并清空对应的展开态。
  const removed = apply(reopened, { type: 'remove-material', id: reportId })
  const remaining = hub.getSelectedRecord(removed)!.product.materials
  assert.equal(remaining.length, 4)
  assert.equal(remaining.some((item) => item.id === reportId), false)
  assert.equal(removed.expandedMaterialId, null)
  assert.equal(removed.notice?.action, 'remove-material')
  assert.ok(removed.notice?.text.includes('不会删除任何真实文件'))

  // 未知资料 / 未知示例 ID 不改变状态。
  assert.equal(hub.hubReducer(removed, { type: 'remove-material', id: 'nope' }), removed)
  assert.equal(
    hub.hubReducer(removed, { type: 'add-sample-material', sampleId: 'nope' }),
    removed,
  )

  // 文本示例直接可查看示例解析，不带待解析占位。
  const addedTasting = apply(
    opened,
    { type: 'add-sample-material', sampleId: 'sample-tasting' },
  )
  const tasting = hub.getSelectedRecord(addedTasting)!.product.materials.at(-1)!
  assert.equal(tasting.label, '资料库说明（示例）.txt')
  assert.equal(tasting.kind, 'text')
  assert.equal(tasting.status, 'ready')
  assert.equal(addedTasting.notice?.action, 'upload-material')
  assert.ok(addedTasting.notice?.text.includes('示例资料列表'))

  // 共享只读资料未被改动。
  assert.equal(shared.demoProduct.materials.length, 3)
})

/* -------------------------------------------------------------------------- */
/* 纯状态：基础认知未生成 → 处理中 → 示例草稿 → 编辑 / 确认                     */
/* -------------------------------------------------------------------------- */

test('U1 基础认知覆盖缺名称校验、处理中占位、示例生成、编辑保存与确认', () => {
  const initial = hub.createInitialHubState()

  // 空名称产品：开始解析 / 生成母文档都被校验拦住，并给出错误提示。
  const emptyProduct = apply(initial, { type: 'create-product' })
  const blocked = apply(
    emptyProduct,
    { type: 'start-cognition' },
    { type: 'set-tab', tab: 'docs' },
    { type: 'generate-all-docs' },
    { type: 'confirm-cognition' },
  )
  assert.equal(blocked.analyzing, false)
  assert.equal(blocked.notice?.kind, 'error')
  assert.equal(blocked.notice?.action, 'confirm-cognition')
  assert.ok(blocked.notice?.text.includes('还没有可确认的基础认知'))

  const blockedParse = apply(emptyProduct, { type: 'start-cognition' })
  assert.equal(blockedParse.analyzing, false)
  assert.equal(blockedParse.notice?.kind, 'error')
  assert.ok(blockedParse.notice?.text.includes('请先填写产品名称'))
  const blockedDocs = apply(emptyProduct, { type: 'generate-all-docs' })
  assert.equal(blockedDocs.notice?.kind, 'error')
  assert.ok(blockedDocs.notice?.text.includes('请先填写产品名称'))
  assert.equal(blockedDocs.tab, 'info')
  assert.deepEqual(hub.getSelectedRecord(blockedDocs)!.docs, {})

  // 缺资料产品：先看到未生成提示，再进入处理中占位，最后到示例草稿。
  const missing = apply(initial, {
    type: 'select-product',
    id: shared.MISSING_MATERIALS_PRODUCT_ID,
  })
  const missingCognitionTab = apply(missing, { type: 'set-tab', tab: 'cognition' })
  assert.equal(hub.getSelectedRecord(missingCognitionTab)!.cognition.status, 'not-generated')
  assert.equal(hub.statusOfRecord(hub.getSelectedRecord(missingCognitionTab)!).text, '待补资料')

  const analyzing = apply(missingCognitionTab, { type: 'start-cognition' })
  assert.equal(analyzing.analyzing, true)
  assert.equal(analyzing.notice?.kind, 'preview')
  assert.equal(analyzing.notice?.action, 'generate-cognition')
  assert.ok(analyzing.notice?.text.includes('正在展示示例处理中占位'))
  // 处理中重复点击不重置状态。
  assert.equal(hub.hubReducer(analyzing, { type: 'start-cognition' }), analyzing)
  // 未开始解析时完成事件是无操作。
  assert.equal(hub.hubReducer(missingCognitionTab, { type: 'cognition-complete' }), missingCognitionTab)

  const completed = hub.hubReducer(analyzing, { type: 'cognition-complete' })
  assert.equal(completed.analyzing, false)
  assert.equal(completed.tab, 'cognition')
  assert.equal(completed.saveState, 'saving')
  const missingCognition = hub.getSelectedRecord(completed)!.cognition
  assert.equal(missingCognition.status, 'draft')
  assert.equal(missingCognition.confidence, 'low')
  assert.equal(missingCognition.summary, shared.missingMaterialsProduct.description)
  assert.equal(missingCognition.targetAudience, '（待补充目标用户）')
  assert.equal(completed.notice?.action, 'generate-cognition')
  assert.ok(completed.notice?.text.includes('已切换到示例基础认知草稿'))

  // 编辑：进入编辑态，空摘要被拦截且不丢编辑内容，保存后成为草稿。
  const editing = apply(completed, { type: 'cognition-edit-start' })
  assert.equal(editing.cognitionEditing, true)
  assert.equal(editing.cognitionDraft?.summary, missingCognition.summary)
  assert.equal(editing.notice?.action, 'edit-cognition')

  const editInvalid = apply(
    editing,
    { type: 'cognition-edit-change', field: 'summary', value: '   ' },
    { type: 'cognition-edit-save' },
  )
  assert.equal(editInvalid.notice?.kind, 'error')
  assert.ok(editInvalid.notice?.text.includes('基础认知摘要不能为空'))
  assert.equal(editInvalid.cognitionEditing, true)
  assert.equal(hub.getSelectedRecord(editInvalid)!.cognition.summary, missingCognition.summary)
  assert.equal(editInvalid.saveVersion, completed.saveVersion)

  const editSaved = apply(
    editInvalid,
    { type: 'cognition-edit-change', field: 'summary', value: '  编辑后的示例摘要  ' },
    { type: 'cognition-edit-change', field: 'targetAudience', value: '关注低糖的年轻人' },
    { type: 'cognition-edit-change', field: 'positioning', value: '午后轻盈气泡饮' },
    { type: 'cognition-edit-change', field: 'tone', value: '清爽、真诚' },
    { type: 'cognition-edit-change', field: 'keywordsText', value: ' 青柚，低糖、青柚\n午后 ' },
    { type: 'cognition-edit-save' },
  )
  const editedCognition = hub.getSelectedRecord(editSaved)!.cognition
  assert.equal(editSaved.cognitionEditing, false)
  assert.equal(editSaved.cognitionDraft, null)
  assert.equal(editedCognition.status, 'draft')
  assert.equal(editedCognition.summary, '编辑后的示例摘要')
  assert.equal(editedCognition.targetAudience, '关注低糖的年轻人')
  assert.equal(editedCognition.positioning, '午后轻盈气泡饮')
  assert.equal(editedCognition.tone, '清爽、真诚')
  assert.deepEqual(editedCognition.keywords, ['青柚', '低糖', '午后'])
  assert.equal(editSaved.notice?.action, 'edit-cognition')
  assert.equal(editSaved.notice?.kind, 'preview')
  assert.equal(editSaved.saveState, 'saving')

  // 取消编辑恢复原值。
  const cancelEdit = apply(
    editSaved,
    { type: 'cognition-edit-start' },
    { type: 'cognition-edit-change', field: 'summary', value: '不应保存' },
    { type: 'cognition-edit-cancel' },
  )
  assert.equal(cancelEdit.cognitionEditing, false)
  assert.equal(cancelEdit.cognitionDraft, null)
  assert.equal(hub.getSelectedRecord(cancelEdit)!.cognition.summary, '编辑后的示例摘要')
  assert.equal(cancelEdit.notice?.action, '取消编辑基础认知')

  // 确认：草稿 → 示例已确认。
  const confirmed = apply(editSaved, { type: 'confirm-cognition' })
  assert.equal(hub.getSelectedRecord(confirmed)!.cognition.status, 'confirmed')
  assert.equal(confirmed.notice?.action, 'confirm-cognition')
  assert.ok(confirmed.notice?.text.includes('已标记为示例确认状态'))
  assert.equal(confirmed.saveState, 'saving')

  // 切换到其它页签会取消未保存的编辑态；切离认知页签清编辑、切离母文档清历史展开。
  const tabLeft = apply(editSaved, { type: 'cognition-edit-start' }, { type: 'set-tab', tab: 'info' })
  assert.equal(tabLeft.tab, 'info')
  assert.equal(tabLeft.cognitionEditing, false)
  assert.equal(tabLeft.cognitionDraft, null)
  assert.equal(apply(tabLeft, { type: 'set-tab', tab: 'cognition' }).cognitionEditing, false)

  assert.deepEqual(snapshotOfShared(), {
    demoProduct: structuredClone(shared.demoProduct),
    missingMaterialsProduct: structuredClone(shared.missingMaterialsProduct),
    demoCognition: structuredClone(shared.demoCognition),
    missingMaterialsCognition: structuredClone(shared.missingMaterialsCognition),
    demoDocs: structuredClone(shared.demoDocs),
  })
})

/* -------------------------------------------------------------------------- */
/* 纯状态：三份母文档从空到生成 / 确认、切换子页签                              */
/* -------------------------------------------------------------------------- */

test('U1 空产品可完整走到三份母文档生成、逐份确认与页签切换', () => {
  const identity = {
    demoProduct: structuredClone(shared.demoProduct),
    missingMaterialsProduct: structuredClone(shared.missingMaterialsProduct),
    demoCognition: structuredClone(shared.demoCognition),
    missingMaterialsCognition: structuredClone(shared.missingMaterialsCognition),
    demoDocs: structuredClone(shared.demoDocs),
  }
  let state = apply(
    hub.createInitialHubState(),
    { type: 'create-product' },
    {
      type: 'update-product',
      patch: {
        name: '青柠气泡茶',
        category: '低糖气泡茶饮',
        brand: '青柠',
        tagline: '一口青柠，清清爽爽',
        description: '面向午后与通勤场景的低糖青柠气泡茶。',
        targetUsers: '午后想喝点清爽的上班族\n关注低糖配方的学生',
        sellingPoints: '真实青柠汁\n0 蔗糖 0 脂肪',
        scenarios: '内容创作\n通勤随身',
        tone: '清爽、松弛、真诚',
        spec: '330ml',
        price: '示例价 6 元',
        notes: '口述补充：适合加冰饮用',
      },
    },
  )
  assert.equal(state.saveState, 'saving')
  state = apply(
    state,
    { type: 'set-tab', tab: 'cognition' },
    { type: 'start-cognition' },
    { type: 'cognition-complete' },
  )
  assert.equal(state.analyzing, false)
  const cognition = hub.getSelectedRecord(state)!.cognition
  assert.equal(cognition.status, 'draft')
  assert.equal(cognition.confidence, 'medium')
  assert.equal(cognition.summary, '面向午后与通勤场景的低糖青柠气泡茶。')
  assert.ok(cognition.keywords.includes('青柠'))
  assert.ok(state.notice?.text.includes('已切换到示例基础认知草稿'))

  state = apply(state, { type: 'confirm-cognition' })
  assert.equal(hub.getSelectedRecord(state)!.cognition.status, 'confirmed')

  // 生成三份母文档：三份均为草稿，旧文档不存在时历史为空。
  state = apply(state, { type: 'generate-all-docs' })
  assert.equal(state.tab, 'docs')
  assert.equal(state.editingDoc, false)
  const generated = hub.getSelectedRecord(state)!
  assert.deepEqual(Object.keys(generated.docs), [...hub.DOC_IDS])
  for (const id of hub.DOC_IDS) {
    const doc = generated.docs[id]!
    assert.equal(doc.productId, 'local-product-1')
    assert.equal(doc.status, 'draft')
    assert.equal(doc.versionLabel, '示例版本 v1.0')
    assert.ok(doc.summary.includes('青柠气泡茶'))
    assert.ok(doc.sections.length >= 4)
    assert.ok(doc.sections.every((section) => section.heading && section.paragraphs.length > 0))
    assert.deepEqual(generated.history[id], undefined)
  }
  assert.ok(
    generated.docs['product-master-doc']!.sections
      .flatMap((section) => section.paragraphs)
      .join('\n')
      .includes('口述补充要点') === false,
  )
  assert.equal(state.notice?.action, 'generate-doc')
  assert.ok(state.notice?.text.includes('已生成三份示例母文档草稿'))
  assert.deepEqual(hub.statusOfRecord(hub.getSelectedRecord(state)!), {
    text: '母文档草稿',
    tone: 'partial',
  })

  // 逐份切换子页签并确认；全部确认后列表状态为「三卡已确认」。
  for (const id of hub.DOC_IDS) {
    state = apply(state, { type: 'open-doc-tab', docTab: id })
    assert.equal(state.docTab, id)
    assert.equal(state.editingDoc, false)
    assert.equal(state.showHistory, false)
    state = apply(state, { type: 'confirm-doc' })
    assert.equal(hub.getSelectedRecord(state)!.docs[id]!.status, 'confirmed')
    assert.equal(state.notice?.action, 'confirm-doc')
    assert.ok(state.notice?.text.includes('已标记为示例确认状态'))
  }
  assert.deepEqual(hub.statusOfRecord(hub.getSelectedRecord(state)!), {
    text: '三卡已确认',
    tone: 'ready',
  })
  assert.equal(state.docTab, 'user-insight-card')
  assert.equal(state.tab, 'docs')
  assert.equal(hub.latestUpdateLabel(hub.getSelectedRecord(state)!), '示例修订（本地预览）')

  // 复制 / 下载只有预览提示，不改动文档状态或版本。
  const beforeCopy = structuredClone(hub.getSelectedRecord(state)!.docs)
  const copied = apply(state, { type: 'copy-doc' })
  assert.deepEqual(hub.getSelectedRecord(copied)!.docs, beforeCopy)
  assert.equal(copied.notice?.kind, 'preview')
  assert.equal(copied.notice?.action, '复制 Markdown')
  assert.ok(copied.notice?.text.includes('不会写入系统剪贴板'))
  assert.ok(copied.notice?.text.includes('UI 预览'))

  const downloaded = apply(state, { type: 'download-doc' })
  assert.deepEqual(hub.getSelectedRecord(downloaded)!.docs, beforeCopy)
  assert.equal(downloaded.notice?.kind, 'unsupported')
  assert.equal(downloaded.notice?.action, '下载 Markdown 文件')
  assert.ok(downloaded.notice?.text.includes('暂未连接真实服务'))
  assert.ok(downloaded.notice?.text.includes('产品用户洞察确认卡-v1.0.md'))

  // 关闭提示。
  assert.equal(apply(copied, { type: 'dismiss-notice' }).notice, null)

  // 共享样例仍然保持只读。
  assert.deepEqual(
    {
      demoProduct: shared.demoProduct,
      missingMaterialsProduct: shared.missingMaterialsProduct,
      demoCognition: shared.demoCognition,
      missingMaterialsCognition: shared.missingMaterialsCognition,
      demoDocs: shared.demoDocs,
    },
    identity,
  )
})

test('U1 母文档编辑、保存、确认、重新生成与历史版本可独立验证', () => {
  let state = apply(hub.createInitialHubState(), { type: 'set-tab', tab: 'docs' })
  const before = hub.getSelectedRecord(state)!.docs['product-master-doc']!
  assert.equal(before.status, 'confirmed')
  assert.equal(before.versionLabel, '示例版本 v1.2')
  assert.equal(state.docTab, 'product-master-doc')
  assert.equal(state.editingDoc, false)

  // 进入编辑态：编辑稿是纯文本，未改数据。
  const editing = apply(state, { type: 'start-edit-doc' })
  assert.equal(editing.editingDoc, true)
  assert.equal(editing.docDraft, hub.serializeDoc(before))
  assert.equal(editing.notice?.action, '编辑母文档')
  assert.equal(editing.notice?.kind, 'preview')
  assert.equal(hub.getSelectedRecord(editing)!.docs['product-master-doc'], before)

  // 空正文保存被拦截，保留编辑态和原文。
  const emptyDraft = apply(
    editing,
    { type: 'change-doc-draft', value: '   \n\n  ' },
    { type: 'save-doc' },
  )
  assert.equal(emptyDraft.editingDoc, true)
  assert.equal(emptyDraft.notice?.kind, 'error')
  assert.ok(emptyDraft.notice?.text.includes('文档正文不能为空'))
  assert.equal(hub.getSelectedRecord(emptyDraft)!.docs['product-master-doc'], before)
  assert.equal(emptyDraft.saveVersion, state.saveVersion)

  // 取消编辑：放弃草稿，原文不变。
  const cancelled = apply(
    editing,
    { type: 'change-doc-draft', value: '# 不应保存' },
    { type: 'cancel-edit-doc' },
  )
  assert.equal(cancelled.editingDoc, false)
  assert.equal(cancelled.docDraft, '')
  assert.equal(cancelled.notice?.action, '取消编辑母文档')
  assert.equal(hub.getSelectedRecord(cancelled)!.docs['product-master-doc'], before)

  // 保存修改：正文进入示例草稿、状态变为 draft，并把 HTML 形状文本当纯文本保留。
  const customText = [
    '# 产品母文档（已改）',
    '',
    '> 自定义摘要',
    '',
    '## 自定义章节',
    '第一段 <b>不应被当作 HTML</b>',
    '<script>alert("x")</script>',
    '',
    '第二段 & <img src=x onerror=bad()>',
    '',
  ].join('\n')
  const saved = apply(
    editing,
    { type: 'change-doc-draft', value: customText },
    { type: 'save-doc' },
  )
  assert.equal(saved.editingDoc, false)
  assert.equal(saved.docDraft, '')
  assert.equal(saved.saveState, 'saving')
  const savedDoc = hub.getSelectedRecord(saved)!.docs['product-master-doc']!
  assert.equal(savedDoc.title, '产品母文档（已改）')
  assert.equal(savedDoc.summary, '自定义摘要')
  assert.equal(savedDoc.status, 'draft')
  assert.equal(savedDoc.versionLabel, '示例版本 v1.2')
  assert.equal(savedDoc.updatedLabel, '示例修订（本地预览）')
  assert.deepEqual(savedDoc.sections, [
    {
      heading: '自定义章节',
      paragraphs: [
        '第一段 <b>不应被当作 HTML</b>\n<script>alert("x")</script>',
        '第二段 & <img src=x onerror=bad()>',
      ],
    },
  ])
  assert.equal(saved.notice?.action, 'save-doc')
  assert.ok(saved.notice?.text.includes('标记为草稿'))
  // 保存编辑不自动生成历史（历史来自重新生成前的旧版本快照）。
  assert.equal(hub.getSelectedRecord(saved)!.history['product-master-doc'], undefined)
  // 其它两份文档不受影响。
  assert.equal(hub.getSelectedRecord(saved)!.docs['selling-point-card']!.status, 'confirmed')

  const confirmed = apply(saved, { type: 'confirm-doc' })
  const confirmedDoc = hub.getSelectedRecord(confirmed)!.docs['product-master-doc']!
  assert.equal(confirmedDoc.status, 'confirmed')
  assert.deepEqual(confirmedDoc.sections, savedDoc.sections)
  assert.equal(confirmed.notice?.action, 'confirm-doc')
  // 已确认文档再确认是无操作。
  assert.equal(hub.hubReducer(confirmed, { type: 'confirm-doc' }), confirmed)

  // 重新生成：旧版本 v1.2（含自定义正文）进入历史，新正文回到共享示例、版本递增为 v1.3。
  const regenerated = apply(confirmed, { type: 'regenerate-doc' })
  const rebuiltDoc = hub.getSelectedRecord(regenerated)!.docs['product-master-doc']!
  assert.equal(rebuiltDoc.status, 'draft')
  assert.equal(rebuiltDoc.versionLabel, '示例版本 v1.3')
  assert.equal(rebuiltDoc.title, shared.demoDocById['product-master-doc']!.title)
  assert.deepEqual(rebuiltDoc.sections, shared.demoDocById['product-master-doc']!.sections)
  assert.equal(regenerated.notice?.action, 'regenerate-doc')
  assert.ok(regenerated.notice?.text.includes('示例版本 v1.3'))
  const history1 = hub.getSelectedRecord(regenerated)!.history['product-master-doc']!
  assert.equal(history1.length, 1)
  assert.equal(history1[0]!.versionLabel, '示例版本 v1.2')
  assert.equal(history1[0]!.summary, '自定义摘要')
  assert.equal(history1[0]!.savedLabel, '示例修订（本地预览）')
  assert.deepEqual(history1[0]!.sections, savedDoc.sections)

  // 历史展开 / 收起只改视图状态。
  const openedHistory = apply(regenerated, { type: 'open-doc-history' })
  assert.equal(openedHistory.showHistory, true)
  assert.equal(openedHistory.notice?.action, 'open-doc-history')
  assert.ok(openedHistory.notice?.text.includes('已展开'))
  assert.equal(openedHistory.docDraft, '')
  const closedHistory = apply(openedHistory, { type: 'open-doc-history' })
  assert.equal(closedHistory.showHistory, false)
  assert.ok(closedHistory.notice?.text.includes('已收起'))

  // 第二次重新生成：历史叠加到 2 条，旧历史快照不被后续修改污染。
  const regeneratedTwice = apply(closedHistory, { type: 'regenerate-doc' })
  const secondHistory = hub.getSelectedRecord(regeneratedTwice)!.history['product-master-doc']!
  assert.equal(secondHistory.length, 2)
  assert.equal(secondHistory[0]!.versionLabel, '示例版本 v1.3')
  assert.equal(secondHistory[1]!.versionLabel, '示例版本 v1.2')
  assert.notEqual(secondHistory[0], secondHistory[1])
  regeneratedTwice.items[0]!.docs['product-master-doc']!.sections[0]!.paragraphs[0] = '页内改写'
  assert.equal(secondHistory[1]!.sections[0]!.paragraphs[0], savedDoc.sections[0]!.paragraphs[0])

  // 切换子页签会退出编辑并收起历史；各子页签有自己的历史。
  const editingAgain = apply(regenerated, { type: 'start-edit-doc' }, { type: 'open-doc-history' })
  const switched = apply(editingAgain, { type: 'open-doc-tab', docTab: 'selling-point-card' })
  assert.equal(switched.docTab, 'selling-point-card')
  assert.equal(switched.editingDoc, false)
  assert.equal(switched.showHistory, false)
  assert.equal(hub.getSelectedRecord(switched)!.history['product-master-doc']!.length, 1)
  assert.equal(hub.getSelectedRecord(switched)!.history['selling-point-card'], undefined)

  // 重新生成第二份 → 第三份；随后「全部重新生成」让三份一起升版并各自压入历史。
  const afterSecond = apply(switched, { type: 'regenerate-doc' })
  const afterThird = apply(
    afterSecond,
    { type: 'open-doc-tab', docTab: 'user-insight-card' },
    { type: 'regenerate-doc' },
  )
  const all = apply(afterThird, { type: 'generate-all-docs' })
  const rebuiltAll = hub.getSelectedRecord(all)!
  assert.equal(all.tab, 'docs')
  assert.equal(rebuiltAll.docs['product-master-doc']!.versionLabel, '示例版本 v1.4')
  assert.equal(rebuiltAll.docs['selling-point-card']!.versionLabel, '示例版本 v1.3')
  assert.equal(rebuiltAll.docs['user-insight-card']!.versionLabel, '示例版本 v1.2')
  assert.equal(rebuiltAll.history['product-master-doc']!.length, 2)
  assert.equal(rebuiltAll.history['selling-point-card']!.length, 2)
  assert.equal(rebuiltAll.history['user-insight-card']!.length, 2)
  for (const id of hub.DOC_IDS) {
    assert.equal(rebuiltAll.docs[id]!.status, 'draft')
  }
  assert.deepEqual(hub.statusOfRecord(rebuiltAll), { text: '母文档草稿', tone: 'partial' })
  assert.equal(hub.hubReducer(hub.createInitialHubState(), { type: 'confirm-doc' }).items[0]!.docs['product-master-doc']!.status, 'confirmed')

  // 缺资料产品没有母文档：重新生成给出错误提示而不是悄悄生成。
  const missing = apply(
    hub.createInitialHubState(),
    { type: 'select-product', id: shared.MISSING_MATERIALS_PRODUCT_ID },
    { type: 'regenerate-doc' },
  )
  assert.equal(missing.notice?.kind, 'error')
  assert.ok(missing.notice?.text.includes('还没有生成'))
  assert.deepEqual(hub.getSelectedRecord(missing)!.docs, {})
})

/* -------------------------------------------------------------------------- */
/* SSR：真实 React 渲染默认与关键状态（本地 Node，无浏览器）                    */
/* -------------------------------------------------------------------------- */

test('U1 SSR 初始样例完整呈现页头、产品列表、产品资料表单与资料区', async () => {
  const html = await render()
  assertIncludes(html, [
    'class="ph-root"',
    'data-page="product-hub"',
    'aria-label="产品中心（UI 预览）"',
    '产品中心',
    'UI 预览',
    '新建产品',
    '产品档案（2）',
    'AI超级助理',
    'AI超级助理 · 待补资料版',
    '三卡已确认',
    '待补资料',
    '1 产品资料',
    '2 基础认知',
    '3 三份母文档',
    '产品名称',
    '产品类别',
    '品牌',
    '规格',
    '价格',
    '一句话卖点',
    '产品简介',
    '目标用户（每行一条）',
    '核心卖点（每行一条）',
    '使用场景（每行一条）',
    '表达语气',
    '产品资料上传',
    '上传资料',
    '口述 / 补充资料',
    '开始 AI 解析',
    '删除产品',
    '产品简报（示例）',
    '规格与费用说明（示例）',
    '常见问题（示例）',
    '已解析（示例）',
    '查看示例解析',
    '不生成真实文件',
  ])
  assert.ok(html.includes('value="AI超级助理"'))
  assert.ok(html.includes('value="软件 / 工具"'))
  assert.ok(html.includes('value="把本人与业务，装进自己的 AI 工作台"'))
  assert.ok(html.includes(shared.demoProduct.description.slice(0, 20)))
  assert.ok(html.includes('企业老板'))
  assert.equal(html.includes('<input type="file"'), false)
  assert.equal(html.includes('data-notice-kind'), false)
  assert.equal(html.includes('data-save-state'), false)
  assert.equal((html.match(/查看示例解析/g) ?? []).length >= 3, true)
})

test('U1 SSR 新建空产品、空名称错误提示、资料面板与删除确认可渲染', async () => {
  const created = apply(hub.createInitialHubState(), { type: 'create-product' })
  const createdHtml = await render(created)
  assertIncludes(createdHtml, [
    '产品档案（3）',
    '未命名产品',
    '还没有上传资料',
    '开始 AI 解析',
    '删除产品',
    'data-notice-kind="preview"',
    'role="status"',
    'UI 预览',
    '未连接真实服务',
    '新建空白示例产品',
  ])
  assert.ok(createdHtml.includes('value=""'))

  const errorState = apply(created, { type: 'start-cognition' })
  const errorHtml = await render(errorState)
  assertIncludes(errorHtml, [
    'data-notice-kind="error"',
    'role="alert"',
    '未完成',
    '请先填写产品名称，再开始解析。',
  ])
  assert.equal(errorHtml.includes('data-notice-kind="preview"'), false)

  const addOpen = apply(
    hub.createInitialHubState(),
    { type: 'open-add-panel' },
  )
  const samplePanelHtml = await render(addOpen)
  assertIncludes(samplePanelHtml, [
    '添加产品资料（示例）',
    '选择示例文件',
    '粘贴文本',
    '资料库说明（示例）.txt',
    '交付与费用说明.md',
    '第三方检测报告（示例）.pdf',
    '产品主图（示例）.png',
    '待解析占位（示例）',
    '添加示例',
    '不会打开文件选择器',
  ])
  assert.equal(samplePanelHtml.includes('<input type="file"'), false)

  const pastePanel = apply(addOpen, { type: 'set-add-mode', mode: 'paste' })
  const pasteHtml = await render(pastePanel)
  assertIncludes(pasteHtml, ['资料名称（可选）', '资料内容', '添加为示例资料', '取消'])
  const pasteError = apply(
    pastePanel,
    { type: 'add-pasted-material' },
  )
  const pasteErrorHtml = await render(pasteError)
  assertIncludes(pasteErrorHtml, [
    '请先输入或粘贴要添加的资料内容。',
    'role="alert"',
    'data-notice-kind="error"',
  ])

  const confirm = apply(created, { type: 'request-delete', id: 'local-product-1' })
  const confirmHtml = await render(confirm)
  assertIncludes(confirmHtml, [
    'role="alertdialog"',
    '确认删除产品',
    '删除产品「未命名产品」及其三份母文档？',
    '确认删除',
    '取消',
    '不会删除任何真实产品档案或数据',
  ])

  const requestedCancel = apply(initialWithDemoDeleting(), { type: 'cancel-delete' })
  const cancelHtml = await render(requestedCancel)
  assertIncludes(cancelHtml, ['取消删除产品', '产品仍保留在本地预览列表中。'])
  assert.equal(cancelHtml.includes('role="alertdialog"'), false)
})

function initialWithDemoDeleting(): hub.ProductHubState {
  return apply(hub.createInitialHubState(), {
    type: 'request-delete',
    id: shared.DEMO_PRODUCT_ID,
  })
}

test('U1 SSR 解析处理中、基础认知展示 / 编辑态与缺资料空态可渲染', async () => {
  const initial = hub.createInitialHubState()
  const processing = apply(
    initial,
    { type: 'select-product', id: shared.MISSING_MATERIALS_PRODUCT_ID },
    { type: 'set-tab', tab: 'cognition' },
  )
  const emptyHtml = await render(processing)
  assertIncludes(emptyHtml, [
    '还没有基础认知',
    '先填写产品资料，再点「开始 AI 解析」。',
  ])
  assert.equal(emptyHtml.includes('产品理解与结构化信息'), false)

  const analyzing = apply(processing, { type: 'start-cognition' })
  const analyzingHtml = await render(analyzing)
  assertIncludes(analyzingHtml, [
    'ph-processing',
    '示例解析处理中…',
    '不会调用模型、上传资料或写入持久存储',
    '解析中（示例）…',
    'disabled=""',
    'data-notice-kind="preview"',
    '正在展示示例处理中占位',
  ])

  const draft = apply(analyzing, { type: 'cognition-complete' })
  const draftHtml = await render(draft)
  assertIncludes(draftHtml, [
    '产品理解与结构化信息',
    '示例草稿 · 待确认',
    '示例置信度：',
    '确认认知',
    '编辑认知',
    '生成三份母文档',
    '重新解析',
    'AI 结构化总结',
    '示例草稿（未调用模型）',
    '（待补充目标用户）',
  ])

  const editing = apply(draft, { type: 'cognition-edit-start' })
  const editingHtml = await render(editing)
  assertIncludes(editingHtml, [
    '编辑基础认知（仅当前页面）',
    '示例草稿 · 编辑中',
    '一句话总结',
    '目标人群',
    '核心定位',
    '表达语气',
    '关键词',
    '保存修改',
    '取消',
  ])
  assert.ok(editingHtml.includes('ph-textarea'))
  assert.ok(editingHtml.includes('今天不加班、软件 / 工具'))

  const demoCognitionHtml = await render(
    apply(initial, { type: 'set-tab', tab: 'cognition' }),
  )
  assertIncludes(demoCognitionHtml, [
    '产品理解与结构化信息',
    '示例已确认',
    '示例置信度：',
    'AI超级助理是一套本地部署的 AI 超级助理工作台',
    '本地部署、越用越像本人的 AI 超级助理工作台（当前聚焦内容创作）',
    '编辑认知',
    '生成三份母文档',
    '重新解析',
    'AI超级助理',
    '本地部署',
    '内容创作',
    '个人IP',
    '今天不加班',
  ])
  assert.equal(demoCognitionHtml.includes('确认认知'), false)
  assert.equal(demoCognitionHtml.includes('还没有基础认知'), false)
})

test('U1 SSR 三份母文档的子页签、正文、编辑、确认与历史区可渲染', async () => {
  const docs = apply(hub.createInitialHubState(), { type: 'set-tab', tab: 'docs' })
  const html = await render(docs)
  assertIncludes(html, [
    'aria-label="三份母文档"',
    '产品母文档',
    '核心卖点卡',
    '用户洞察卡',
    'AI 产品知识员',
    'AI 产品营销员',
    'AI 用户洞察员',
    '已确认',
    '产品知识母文档-v1.2.md',
    '示例确认 · 示例修订 03',
    '编辑',
    '重新生成',
    '复制',
    '下载',
    '全部重新生成',
    '产品定义',
    '组成与交付',
    '规格与费用',
    '使用场景',
    '适用范围与边界',
    '29,800 元/套',
    '不承诺用了 AI 就一定增长、降本、省人、成交',
  ])
  assert.equal(html.includes('确认入库'), false)
  assert.equal(html.includes('历史版本'), false)
  assert.equal(html.includes('ph-doc-editor'), false)

  // 切换到核心卖点卡：正文换成对应的共享样例，子页签选中态变化。
  const card = apply(docs, { type: 'open-doc-tab', docTab: 'selling-point-card' })
  const cardHtml = await render(card)
  assertIncludes(cardHtml, ['产品核心卖点确认卡-v1.1.md', '一句话卖点', '三个支撑点', '证据与表达边界'])
  // 主步骤页签「3 三份母文档」与当前子页签「核心卖点卡」各有一个选中态。
  assert.equal((cardHtml.match(/aria-selected="true"/g) ?? []).length, 2)

  const editing = apply(docs, { type: 'start-edit-doc' })
  const editingHtml = await render(editing)
  assertIncludes(editingHtml, ['ph-doc-editor', '保存修改', '取消', '编辑母文档'])
  assert.ok(editingHtml.includes('# 产品母文档'))

  const emptyEditor = apply(editing, { type: 'change-doc-draft', value: '  ' }, { type: 'save-doc' })
  const emptyEditorHtml = await render(emptyEditor)
  assertIncludes(emptyEditorHtml, ['data-notice-kind="error"', '文档正文不能为空'])

  const regenerated = apply(docs, { type: 'regenerate-doc' })
  const regeneratedHtml = await render(regenerated)
  assertIncludes(regeneratedHtml, [
    '确认入库',
    '示例草稿',
    '产品知识母文档-v1.3.md',
    '历史版本（1）',
    '全部重新生成',
  ])
  assert.equal(regeneratedHtml.includes('示例版本 v1.2'), false)
  assert.ok(regeneratedHtml.includes('aria-expanded="false"'))

  const historyOpen = apply(regenerated, { type: 'open-doc-history' })
  const historyHtml = await render(historyOpen)
  assertIncludes(historyHtml, [
    '历史版本（1）',
    'aria-expanded="true"',
    '示例版本 v1.2',
    '示例修订 03',
    '产品定义',
  ])

  const docEmpty = apply(
    hub.createInitialHubState(),
    { type: 'select-product', id: shared.MISSING_MATERIALS_PRODUCT_ID },
    { type: 'set-tab', tab: 'docs' },
  )
  const docEmptyHtml = await render(docEmpty)
  assertIncludes(docEmptyHtml, [
    '还没有生成三份母文档',
    '先完成基础认知，再点「生成三份母文档」。',
    '生成三份母文档',
  ])
})

test('U1 SSR 示例资料解析展开 / 待解析占位与第 2 个页签外状态可渲染', async () => {
  const initial = hub.createInitialHubState()
  const expanded = apply(initial, { type: 'toggle-material-parse', id: 'material-spec' })
  const html = await render(expanded)
  assertIncludes(html, [
    'data-material-preview="material-spec"',
    '示例解析结果',
    '文档资料 · 仅示例文本',
    '29,800 元/套；',
    '收起示例解析',
    'data-notice-kind="preview"',
    '已展示示例解析文本',
  ])

  const pending = apply(
    initial,
    { type: 'open-add-panel' },
    { type: 'add-sample-material', sampleId: 'sample-label' },
  )
  const pendingHtml = await render(pending)
  assertIncludes(pendingHtml, [
    '产品主图（示例）.png',
    '待解析（示例）',
    '查看示例解析',
    '上传占位（示例）',
  ])
  const parsedPending = apply(pending, { type: 'toggle-material-parse', id: 'local-material-1' })
  const parsedPendingHtml = await render(parsedPending)
  assertIncludes(parsedPendingHtml, [
    'data-material-preview="local-material-1"',
    '示例图片说明',
    '图片资料 · 仅示例文本',
    '收起示例解析',
  ])

  const removed = apply(initial, { type: 'remove-material', id: 'material-brief' })
  const removedHtml = await render(removed)
  assert.equal(removedHtml.includes('title="产品简报（示例）"'), false)
  assertIncludes(removedHtml, ['data-notice-kind="preview"', '移除资料'])

  const selectedMissing = apply(initial, {
    type: 'select-product',
    id: shared.MISSING_MATERIALS_PRODUCT_ID,
  })
  const missingHtml = await render(selectedMissing)
  assertIncludes(missingHtml, [
    'AI超级助理 · 待补资料版',
    '还没有上传资料',
    '待补资料',
    '产品档案（2）',
  ])
  assert.ok(missingHtml.includes('value="AI超级助理 · 待补资料版"'))
})

test('U1 SSR 删除至空态展示创建入口；可编辑文本按纯文本转义，不执行 HTML', async () => {
  const initial = hub.createInitialHubState()
  const empty = apply(
    initial,
    { type: 'request-delete', id: shared.DEMO_PRODUCT_ID },
    { type: 'confirm-delete' },
    { type: 'request-delete', id: shared.MISSING_MATERIALS_PRODUCT_ID },
    { type: 'confirm-delete' },
  )
  const emptyHtml = await render(empty)
  assertIncludes(emptyHtml, [
    '产品档案（0）',
    '还没有产品档案。',
    '点「新建产品」开始整理第一个产品。',
    '从一份产品资料开始',
    '填写产品名称、类别、规格、品牌和简介',
    '新建产品',
    'UI 预览',
  ])
  assert.equal(emptyHtml.includes('ph-head-title'), false)
  assert.equal((emptyHtml.match(/新建产品/g) ?? []).length, 3)

  // 产品名、简介、资料内容、认知与文档正文全部只按文本渲染。
  let xss = apply(
    initial,
    { type: 'update-product', patch: { name: '<b>产品名</b><script>alert("name")</script>' } },
    { type: 'set-tab', tab: 'cognition' },
    { type: 'start-cognition' },
    { type: 'cognition-complete' },
    { type: 'set-tab', tab: 'docs' },
    { type: 'start-edit-doc' },
  )
  xss = apply(
    xss,
    {
      type: 'change-doc-draft',
      value: '# 标题<script>alert("title")</script>\n\n> 摘要<img src=x onerror=bad()>\n\n## 章节\n正文 <iframe src="javascript:alert(1)"></iframe>\n',
    },
    { type: 'save-doc' },
  )
  assert.equal(hub.getSelectedRecord(xss)!.docs['product-master-doc']!.status, 'draft')
  const xssHtml = await render(xss)
  assert.ok(xssHtml.includes('&lt;b&gt;产品名&lt;/b&gt;&lt;script&gt;alert(&quot;name&quot;)&lt;/script&gt;'))
  assert.ok(xssHtml.includes('&lt;script&gt;alert(&quot;title&quot;)&lt;/script&gt;'))
  assert.ok(xssHtml.includes('&lt;img src=x onerror=bad()&gt;'))
  assert.ok(xssHtml.includes('&lt;iframe src=&quot;javascript:alert(1)&quot;&gt;&lt;/iframe&gt;'))
  assert.equal(/<script\b/i.test(xssHtml), false)
  assert.equal(/<iframe\b/i.test(xssHtml), false)
  assert.equal(/<img[^>]*\bonerror\s*=/i.test(xssHtml), false)
  assert.equal(/href="javascript:/i.test(xssHtml), false)
  assert.equal(/src="javascript:/i.test(xssHtml), false)
})

test('U1 SSR 预览提示文案明确「UI 预览 / 未连接真实服务 / 不落盘」，各标准动作均不伪报真实成功', () => {
  const before = snapshotOfShared()
  let state = hub.createInitialHubState()
  const actions: Array<{ action: hub.HubAction; expectedAction: string }> = [
    { action: { type: 'select-product', id: shared.MISSING_MATERIALS_PRODUCT_ID }, expectedAction: 'select-product' },
    { action: { type: 'select-product', id: shared.DEMO_PRODUCT_ID }, expectedAction: 'select-product' },
    { action: { type: 'create-product' }, expectedAction: 'create-product' },
    {
      action: { type: 'update-product', patch: { name: '示例产品' } },
      expectedAction: '',
    },
    { action: { type: 'rename-start' }, expectedAction: '' },
    { action: { type: 'rename-save' }, expectedAction: 'rename-product' },
    { action: { type: 'open-add-panel' }, expectedAction: '打开添加资料面板' },
    { action: { type: 'add-sample-material', sampleId: 'sample-report' }, expectedAction: 'upload-material' },
    { action: { type: 'add-sample-material', sampleId: 'sample-tasting' }, expectedAction: 'upload-material' },
    { action: { type: 'toggle-material-parse', id: 'local-material-1' }, expectedAction: 'parse-material' },
    { action: { type: 'remove-material', id: 'local-material-2' }, expectedAction: 'remove-material' },
    { action: { type: 'start-cognition' }, expectedAction: 'generate-cognition' },
    { action: { type: 'cognition-complete' }, expectedAction: 'generate-cognition' },
    { action: { type: 'cognition-edit-start' }, expectedAction: 'edit-cognition' },
    { action: { type: 'cognition-edit-save' }, expectedAction: 'edit-cognition' },
    { action: { type: 'confirm-cognition' }, expectedAction: 'confirm-cognition' },
    { action: { type: 'generate-all-docs' }, expectedAction: 'generate-doc' },
    { action: { type: 'regenerate-doc' }, expectedAction: 'regenerate-doc' },
    { action: { type: 'start-edit-doc' }, expectedAction: '编辑母文档' },
    { action: { type: 'save-doc' }, expectedAction: 'save-doc' },
    { action: { type: 'confirm-doc' }, expectedAction: 'confirm-doc' },
    { action: { type: 'open-doc-history' }, expectedAction: 'open-doc-history' },
    { action: { type: 'copy-doc' }, expectedAction: '复制 Markdown' },
    { action: { type: 'download-doc' }, expectedAction: '下载 Markdown 文件' },
    { action: { type: 'request-delete', id: 'local-product-1' }, expectedAction: '' },
    { action: { type: 'cancel-delete' }, expectedAction: '取消删除产品' },
    { action: { type: 'request-delete', id: 'local-product-1' }, expectedAction: '' },
    { action: { type: 'confirm-delete' }, expectedAction: 'delete-product' },
  ]
  for (const { action, expectedAction } of actions) {
    const next = hub.hubReducer(state, action)
    if (expectedAction) {
      assert.ok(next.notice, `${action.type} 应给出提示`)
      assert.equal(next.notice.action, expectedAction, `${action.type} 的 action`)
      if (next.notice.kind !== 'error') {
        assert.ok(next.notice.text.includes('UI 预览'), `${action.type} 提示应带 UI 预览`)
        assert.ok(
          next.notice.text.includes('未连接真实服务') || next.notice.text.includes('暂未连接真实服务'),
          `${action.type} 提示应说明未连接真实服务`,
        )
        if (next.notice.kind === 'preview') {
          assert.ok(
            next.notice.text.includes('不会调用模型') || next.notice.text.includes('不会生成真实文件'),
            `${action.type} 提示应说明不会产生真实文件/调用`,
          )
        }
      }
    }
    state = next
  }
  assert.equal(shared.previewFooterNote('zh-CN').includes('不调用模型、不上传、不持久保存、不生成真实文件'), true)
  assert.deepEqual(snapshotOfShared(), before)
})
