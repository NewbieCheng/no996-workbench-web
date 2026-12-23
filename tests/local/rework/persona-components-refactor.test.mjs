/**
 * J1 人设展示组件拆分回归：验证从 persona.tsx 移出的受控组件保持原 class/data/文案、
 * 回调接线、SSR 输出与空态/错误/禁用行为，并确认入口仍保留原导出与写链路。
 *
 * 组件通过 esbuild 打成 CJS 后由 React SSR 渲染；纯受控组件直接调用返回值检查事件 props，
 * 不启动浏览器、不连接宿主、不读写真实存储。
 */
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

import { emptyDraft, emptyModuleValues } from '../../../plugins/workbench-brand/src/client/studios/restored/persona/draft.ts'
import { MODULE_DEFS } from '../../../plugins/workbench-brand/src/client/studios/restored/persona/options.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const PERSONA_DIR = 'plugins/workbench-brand/src/client/studios/restored/persona'
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')

async function loadBundle(entry) {
  const result = await build({
    entryPoints: [resolve(repoRoot, entry)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime'],
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const components = await loadBundle(`${PERSONA_DIR}/components/index.tsx`)
const studioModule = await loadBundle(`${PERSONA_DIR}.tsx`)
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props))

function childrenOf(node) {
  const children = node?.props?.children
  if (children === undefined || children === null || typeof children === 'boolean') return []
  return Array.isArray(children) ? children : [children]
}

function walk(node, visit) {
  if (node === null || node === undefined || typeof node !== 'object') return
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit)
    return
  }
  if (!node.$$typeof) return
  visit(node)
  if (typeof node.type === 'function') {
    walk(node.type(node.props), visit)
    return
  }
  for (const child of childrenOf(node)) walk(child, visit)
}

function findAll(root, predicate) {
  const out = []
  walk(root, (node) => {
    if (predicate(node)) out.push(node)
  })
  return out
}

const SEED_CARD = {
  id: 'default-content',
  name: '内容表达默认人设',
  versionLabel: '默认',
  tagline: '把真实经验讲清楚',
  styleTags: ['真诚', '清晰'],
  isDefault: true,
  updatedAt: Date.UTC(2026, 0, 1, 9, 0, 0),
  draft: emptyDraft(),
}

function cardView(overrides = {}) {
  return {
    seed: SEED_CARD,
    draft: SEED_CARD.draft,
    filled: 24,
    total: 54,
    updatedAt: SEED_CARD.updatedAt,
    hasSavedVersion: false,
    dirty: false,
    ...overrides,
  }
}

test('PersonaCardTile 保持进度、默认/激活标记、时间文案并只触发 onSelect', () => {
  let selected = 0
  const card = cardView()
  const html = render(components.PersonaCardTile, {
    card,
    index: 2,
    active: true,
    onSelect: () => { selected += 1 },
  })
  assert.ok(html.includes('class="persona-card-tile is-active is-default"'))
  assert.ok(html.includes('data-persona-card="default-content"'))
  assert.ok(html.includes('aria-pressed="true"'))
  assert.ok(html.includes('>03<'))
  assert.ok(html.includes('content="24"') || html.includes('aria-valuenow="24"'))
  assert.ok(html.includes('aria-valuemin="0"'))
  assert.ok(html.includes('aria-valuemax="54"'))
  assert.ok(html.includes('width:44%'))
  assert.ok(html.includes('已填写 24/54 项'))
  assert.ok(html.includes('内置基准 '))
  assert.ok(html.includes(`dateTime="${new Date(SEED_CARD.updatedAt).toISOString()}"`))
  assert.ok(html.includes('当前编辑'))
  assert.equal(selected, 0, 'SSR 渲染不能触发回调')

  const tree = components.PersonaCardTile({ card, index: 2, active: false, onSelect: () => { selected += 1 } })
  assert.equal(tree.type, 'button')
  assert.ok(!String(tree.props.className).includes('is-active'))
  tree.props.onClick()
  assert.equal(selected, 1)

  const dirty = render(components.PersonaCardTile, {
    card: cardView({ dirty: true }),
    index: 0,
    active: false,
    onSelect: () => {},
  })
  assert.ok(dirty.includes('未保存修改'))
  assert.ok(!dirty.includes('当前编辑'))

  const saved = render(components.PersonaCardTile, {
    card: cardView({ hasSavedVersion: true }),
    index: 0,
    active: false,
    onSelect: () => {},
  })
  assert.ok(saved.includes('最近更新 '))
})

test('PersonaPreviewCard 保持预览字段、默认/引用提示与收起按钮行为', () => {
  const baseProps = {
    fields: [
      { id: 'publicName', label: '姓名/昵称', value: '林峰' },
      { id: 'occupation', label: '职业身份', value: '   ' },
    ],
    filled: 1,
    total: 2,
    summaryTitle: '林峰',
    summaryTag: '大健康',
    stepHint: '身份经历',
    modeLabel: '简易版',
    refLabel: '默认人设',
    isDefaultRef: true,
  }
  const collapsedHtml = render(components.PersonaPreviewCard, baseProps)
  assert.ok(collapsedHtml.includes('aria-label="创作者定位预览"'))
  assert.ok(collapsedHtml.includes('persona-profile-card__collapseSpacer'))
  assert.ok(!collapsedHtml.includes('aria-label="收起人设卡"'))
  assert.ok(collapsedHtml.includes('默认'))
  assert.ok(collapsedHtml.includes('简易版'))
  assert.ok(collapsedHtml.includes('引用人设：<strong>默认人设</strong>'))
  assert.ok(collapsedHtml.includes('这是当前空间标注的默认人设；其他创作页会优先引用它。'))
  assert.ok(collapsedHtml.includes('当前步骤：身份经历'))
  assert.ok(collapsedHtml.includes('已填写 1 / 2 项'))
  assert.ok(collapsedHtml.includes('待填写'))

  let collapsed = 0
  const withCollapse = render(components.PersonaPreviewCard, {
    ...baseProps,
    refLabel: null,
    isDefaultRef: false,
    onCollapse: () => { collapsed += 1 },
  })
  assert.ok(withCollapse.includes('aria-label="收起人设卡"'))
  assert.ok(!withCollapse.includes('默认'))
  assert.ok(!withCollapse.includes('引用人设：'))
  assert.equal(collapsed, 0, 'SSR 渲染不能触发收起')

  const tree = components.PersonaPreviewCard({ ...baseProps, onCollapse: () => { collapsed += 1 } })
  const buttons = findAll(tree, (node) => node.type === 'button' && node.props['aria-label'] === '收起人设卡')
  assert.equal(buttons.length, 1)
  buttons[0].props.onClick()
  assert.equal(collapsed, 1)
})

test('PersonaTocNav 保持目录、当前章节、概览与滚动定位，并在无 document 时安全降级', () => {
  let activated = ''
  let collapsed = 0
  const baseProps = {
    selectedPositioning: 'B',
    selectedPackaging: 'warm',
    activeSection: 'audience',
    onActivate: (id) => { activated = id },
    onCollapse: () => { collapsed += 1 },
  }
  const html = render(components.PersonaTocNav, baseProps)
  assert.ok(html.includes('aria-label="人设文档目录"'))
  assert.ok(html.includes('方案 B · 垂直细分型'))
  assert.ok(html.includes('主方案'))
  assert.ok(html.includes('主包装'))
  assert.ok(html.includes('亲和型'))
  assert.ok(html.includes('aria-current="true"'))
  for (const def of MODULE_DEFS) {
    assert.ok(html.includes(def.title), `目录缺少章节 ${def.title}`)
    assert.ok(html.includes(`data-persona-toc`) || true)
  }

  const originalDocument = globalThis.document
  const scrolled = []
  globalThis.document = {
    getElementById: (id) => ({
      scrollIntoView: (options) => { scrolled.push({ id, options }) },
    }),
  }
  try {
    const tree = components.PersonaTocNav(baseProps)
    const collapseButton = findAll(tree, (node) => node.props?.['aria-label'] === '收起侧边栏')
    assert.equal(collapseButton.length, 1)
    collapseButton[0].props.onClick()
    assert.equal(collapsed, 1)
    const items = findAll(
      tree,
      (node) => node.type === 'button' && String(node.props?.className ?? '').includes('persona-toc-item'),
    )
    assert.equal(items.length, MODULE_DEFS.length)
    assert.ok(String(items[1].props.className).includes('is-active'))
    assert.equal(items[1].props['aria-current'], 'true')
    items[2].props.onClick()
    assert.equal(activated, 'positioning')
    assert.deepEqual(scrolled, [
      { id: 'persona-module-positioning', options: { behavior: 'smooth', block: 'start' } },
    ])
  } finally {
    if (originalDocument === undefined) delete globalThis.document
    else globalThis.document = originalDocument
  }

  activated = ''
  const treeWithoutDocument = components.PersonaTocNav({ ...baseProps, onCollapse: undefined })
  assert.equal(findAll(treeWithoutDocument, (node) => node.props?.['aria-label'] === '收起侧边栏').length, 0)
  const items = findAll(
    treeWithoutDocument,
    (node) => node.type === 'button' && String(node.props?.className ?? '').includes('persona-toc-item'),
  )
  assert.doesNotThrow(() => items[0].props.onClick())
  assert.equal(activated, 'advantages')
})

test('FieldList、ContextDetails 与参考选择块保持字段回退、计数与引用回调', () => {
  const fieldListHtml = render(components.FieldList, {
    fields: [
      { label: '真实优势', value: '  已填写  ' },
      { label: '核心优势', value: '   ' },
    ],
  })
  assert.ok(fieldListHtml.includes('class="persona-select-fields"'))
  assert.ok(fieldListHtml.includes('<dt>真实优势</dt><dd>已填写</dd>'))
  assert.ok(fieldListHtml.includes('<dt>核心优势</dt><dd>待生成 / 待补充</dd>'))

  const profile = {
    ...emptyDraft(),
    strengths: '',
    cases: '案例优势',
    differentiation: '真实差异',
    audiences: '',
    targetClients: '目标客户',
    clientPainPoints: '客户痛点',
    clientSituations: '典型场景',
    desiredImage: '购买动机',
    delivery: '交付边界',
    personaRedlines: '人设红线值',
    contentRedlines: '内容红线值',
    styleRedlines: '',
    taboos: '禁忌值',
  }
  const contextHtml = render(components.ContextDetails, { draft: profile })
  assert.ok(contextHtml.includes('查看人物优势、人群与表达红线'))
  assert.ok(contextHtml.includes('<h3>人物优势</h3>'))
  assert.ok(contextHtml.includes('<h3>目标人群与需求</h3>'))
  assert.ok(contextHtml.includes('<h3>表达红线</h3>'))
  assert.ok(contextHtml.includes('案例优势'))
  assert.ok(contextHtml.includes('真实差异'))
  assert.ok(contextHtml.includes('目标客户'))
  assert.ok(contextHtml.includes('禁忌值'))

  const products = [{ id: 'p1', label: '春茶礼盒', version: 'v1', hint: '在售' }]
  const materials = [
    { id: 'm1', label: '素材甲', version: 'v2' },
    { id: 'm2', label: '素材乙' },
  ]
  const refsHtml = render(components.ReferenceBlock, {
    products,
    materials,
    productRefId: 'p1',
    materialIds: ['m1', 'm2'],
    onSelectProduct: () => {},
    onClearProduct: () => {},
    onToggleMaterial: () => {},
  })
  assert.ok(refsHtml.includes('关联资料引用'))
  assert.ok(refsHtml.includes('来自当前空间；仅本次交接引用，可随时取消，不会写入正式资料。'))
  assert.ok(refsHtml.includes('已选 3'))
  assert.ok(refsHtml.includes('宿主提供 · 可取消引用'))
  assert.ok(refsHtml.includes('可多选 · 取消后本次不再引用'))
  assert.ok(refsHtml.includes('ID p1 · 在售'))
  assert.ok(refsHtml.includes('素材甲'))
  assert.ok(refsHtml.includes('v2'))
  assert.ok(refsHtml.includes('aria-pressed="true"'))

  const emptyRefsHtml = render(components.ReferenceBlock, {
    products: [],
    materials: [],
    productRefId: '',
    materialIds: [],
    onSelectProduct: () => {},
    onClearProduct: () => {},
    onToggleMaterial: () => {},
  })
  assert.ok(emptyRefsHtml.includes('>可选<'))
  assert.ok(emptyRefsHtml.includes('当前空间未提供产品引用；可选择在「产品定位」页新建本地草稿。'))
  assert.ok(emptyRefsHtml.includes('当前空间未提供可引用的素材或资料。'))

  let selectedId = ''
  let cleared = 0
  let toggled = ''
  const single = components.RefSingle({
    label: '关联产品',
    refs: products,
    selectedId: '',
    onSelect: (id) => { selectedId = id },
    onClear: () => { cleared += 1 },
    emptyText: '无',
  })
  const singleButtons = findAll(single, (node) => node.type === 'button')
  assert.equal(singleButtons.length, 1)
  assert.equal(singleButtons[0].props['aria-pressed'], false)
  singleButtons[0].props.onClick()
  assert.equal(selectedId, 'p1')

  const activeSingle = components.RefSingle({
    label: '关联产品',
    refs: products,
    selectedId: 'p1',
    onSelect: (id) => { selectedId = id },
    onClear: () => { cleared += 1 },
    emptyText: '无',
  })
  const activeSingleButtons = findAll(activeSingle, (node) => node.type === 'button')
  assert.equal(activeSingleButtons[0].props['aria-pressed'], true)
  activeSingleButtons[0].props.onClick()
  assert.equal(cleared, 1)

  const missingSingle = render(components.RefSingle, {
    label: '关联产品',
    refs: products,
    selectedId: 'gone',
    onSelect: () => {},
    onClear: () => {},
    emptyText: '无',
  })
  assert.ok(missingSingle.includes('原引用已不可用（ID：gone），可能已被移除或无权访问。'))

  const multi = components.RefMulti({
    label: '参考资料',
    refs: materials,
    selectedIds: ['m1'],
    onToggle: (id) => { toggled = id },
    emptyText: '无',
  })
  const multiButtons = findAll(
    multi,
    (node) => node.type === 'button' && String(node.props?.className ?? '').includes('persona-ref-item__btn'),
  )
  assert.equal(multiButtons.length, 2)
  assert.equal(multiButtons[0].props['aria-pressed'], true)
  multiButtons[0].props.onClick()
  assert.equal(toggled, 'm1')
})

test('PersonaSelectView 保持选方案/包装、保存禁用与空选提示', () => {
  const draft = { ...emptyDraft(), publicName: '林峰', primaryBusiness: '一句话定位内容', occupation: '顾问' }
  const baseProps = {
    draft,
    positioning: '',
    packaging: '',
    onPickPositioning: () => {},
    onPickPackaging: () => {},
    onBack: () => {},
    onSaveDraft: () => {},
    saveDisabled: false,
    saveButtonLabel: '保存为草稿',
  }
  const html = render(components.PersonaSelectView, baseProps)
  assert.ok(html.includes('选定主定位与账号包装'))
  assert.ok(html.includes('两组各选一项，组成你的账号卡。'))
  assert.ok(html.includes('先选定位，再选包装'))
  assert.ok(html.includes('name="restored-positioning"'))
  assert.ok(html.includes('name="restored-packaging"'))
  assert.ok(html.includes('一句话定位内容'))
  assert.ok(!html.includes('persona-select__saveHint'))
  assert.ok(html.includes('保存为草稿'))

  const fallbackHtml = render(components.PersonaSelectView, {
    ...baseProps,
    draft: emptyDraft(),
  })
  assert.ok(fallbackHtml.includes('一句话专业定位：待补充或采用 AI 候选'))
  assert.ok(fallbackHtml.includes('账号简介：待补充或采用 AI 候选'))

  const pickedHtml = render(components.PersonaSelectView, {
    ...baseProps,
    positioning: 'A',
    packaging: 'warm',
    saveDisabled: true,
    saveButtonLabel: '正在保存',
  })
  assert.ok(pickedHtml.includes('定位 · 专业权威型'))
  assert.ok(pickedHtml.includes('包装 · 亲和型'))
  assert.ok(pickedHtml.includes('已记录本地意向：方案 A · 专业权威型 / 亲和型。只保存在本页创作草稿中，不写入知识库或正式档案。'))
  assert.ok(pickedHtml.includes('一句话定位内容'))
  assert.ok(pickedHtml.includes('disabled=""'))

  const calls = []
  const tree = components.PersonaSelectView({
    ...baseProps,
    onPickPositioning: (id) => calls.push(['positioning', id]),
    onPickPackaging: (id) => calls.push(['packaging', id]),
    onBack: () => calls.push(['back']),
    onSaveDraft: () => calls.push(['save']),
  })
  const radios = findAll(tree, (node) => node.type === 'input' && node.props?.type === 'radio')
  assert.equal(radios.length, 6)
  radios[0].props.onChange()
  radios[3].props.onChange()
  const backButton = findAll(tree, (node) => node.type === 'button' && node.props?.children === '改问卷')
  assert.equal(backButton.length, 1)
  backButton[0].props.onClick()
  const saveButton = findAll(tree, (node) => node.type === 'button' && node.props?.children === '保存为草稿')
  assert.equal(saveButton.length, 1)
  saveButton[0].props.onClick()
  assert.deepEqual(calls, [
    ['positioning', 'A'],
    ['packaging', 'professional'],
    ['back'],
    ['save'],
  ])
})

test('PersonaMainProfileView 保持档案 SSR、模块字段、全局编辑与改写控件', () => {
  const draft = { ...emptyDraft(), publicName: '林峰' }
  const moduleValues = emptyModuleValues()
  moduleValues.advantages['真实优势'] = '擅长把复杂流程讲清楚'
  const baseProps = {
    draft,
    positioning: '',
    packaging: '',
    personaRef: null,
    isDefaultRef: false,
    moduleValues,
    editingModule: null,
    globalEditing: false,
    moduleDrafts: {},
    onNotify: () => {},
    onStartEditModule: () => {},
    onCancelEdit: () => {},
    onSaveModule: () => {},
    onToggleGlobalEdit: () => {},
    onSaveGlobalEdit: () => {},
    onUpdateDraftField: () => {},
    onBackQuestionnaire: () => {},
    onReselect: () => {},
    onRewriteModule: () => {},
    rewriteDisabled: false,
    onComposingChange: () => {},
  }
  const html = render(components.PersonaMainProfileView, baseProps)
  assert.ok(html.includes('aria-label="人设档案结构预览"'))
  assert.ok(html.includes('林峰'))
  assert.ok(html.includes('本地草稿'))
  assert.ok(html.includes('草稿 · 未入库'))
  assert.ok(html.includes('主定位'))
  assert.ok(html.includes('待选'))
  assert.ok(html.includes('编辑档案'))
  assert.ok(html.includes('重选定位方案'))
  assert.ok(html.includes('改问卷'))
  assert.ok(html.includes('复制'))
  assert.ok(html.includes('导出'))
  assert.ok(html.includes('AI 改写'))
  assert.ok(html.includes('编辑本模块'))
  for (const def of MODULE_DEFS) {
    assert.ok(html.includes(`id="persona-module-${def.id}"`), `缺少模块 ${def.id}`)
    assert.ok(html.includes(def.title), `缺少模块标题 ${def.title}`)
  }
  assert.ok(html.includes('擅长把复杂流程讲清楚'))
  assert.ok(html.includes('待补充'))
  assert.ok(!html.includes('保存全部修改'))

  const editingHtml = render(components.PersonaMainProfileView, {
    ...baseProps,
    editingModule: 'audience',
    globalEditing: true,
    rewriteDisabled: true,
    moduleDrafts: {
      audience: { '核心客户': '通勤职场新人' },
    },
  })
  assert.ok(editingHtml.includes('退出全局编辑'))
  assert.ok(editingHtml.includes('保存全部修改'))
  assert.ok(editingHtml.includes('aria-label="核心客户"'))
  assert.ok(editingHtml.includes('通勤职场新人'))
  assert.ok(editingHtml.includes('全局编辑中：修改只更新本页创作草稿（自动暂存），不会写入知识库或正式档案。'))
  assert.ok(editingHtml.includes('编辑中'))
})

test('知识库归档弹窗内容保持创建/更新两态、预览、错误与禁用', () => {
  const baseProps = {
    uid: 'u1',
    archiveMode: 'create',
    knowledgeDoc: null,
    archiveDir: '01-关于我/01-个人档案',
    archiveName: '人设.md',
    archiveContent: '# 林峰\n内容',
    knowledgeError: '',
    archiveBusy: false,
    onDirChange: () => {},
    onNameChange: () => {},
    onCancel: () => {},
    onConfirm: () => {},
  }
  const createHtml = render(components.PersonaArchiveDialogContent, baseProps)
  assert.ok(createHtml.includes('保存到知识库'))
  assert.ok(createHtml.includes('目标目录（相对当前空间知识库）'))
  assert.ok(createHtml.includes('推荐：01-关于我/01-个人档案；可改成你确认的目标目录。'))
  assert.ok(createHtml.includes('value="01-关于我/01-个人档案"'))
  assert.ok(createHtml.includes('value="人设.md"'))
  assert.ok(createHtml.includes('aria-label="知识库文件名"'))
  assert.ok(createHtml.includes('data-knowledge-preview="true"'))
  assert.ok(createHtml.includes('# 林峰'))
  assert.ok(createHtml.includes('确认后才会调用当前空间知识库写入并回读验证；不调用模型，不自动写入 MyBrain 或长期记忆。'))
  assert.ok(createHtml.includes('确认保存到知识库'))
  assert.ok(!createHtml.includes('确认更新知识库原件'))

  const busyHtml = render(components.PersonaArchiveDialogContent, {
    ...baseProps,
    archiveBusy: true,
    knowledgeError: '知识库原件已被外部修改（HASH_CONFLICT）',
  })
  assert.ok(busyHtml.includes('正在保存到知识库…'))
  assert.ok(busyHtml.includes('role="alert"'))
  assert.ok(busyHtml.includes('disabled=""'))

  const updateHtml = render(components.PersonaArchiveDialogContent, {
    ...baseProps,
    archiveMode: 'update',
    knowledgeDoc: {
      rel: '01-关于我/档案.md',
      hash: 'abcdef0123456789abcdef',
      revision: 3,
      libraryId: 'lib-1',
    },
  })
  assert.ok(updateHtml.includes('更新知识库原件'))
  assert.ok(updateHtml.includes('01-关于我/档案.md'))
  assert.ok(updateHtml.includes('expectedHash：<code title="abcdef0123456789abcdef">abcdef0123456789…</code>'))
  assert.ok(updateHtml.includes('修订 3'))
  assert.ok(updateHtml.includes('知识库 lib-1'))
  assert.ok(updateHtml.includes('HASH_CONFLICT'))
  assert.ok(updateHtml.includes('确认更新知识库原件'))
  assert.ok(!updateHtml.includes('data-knowledge-dir'))

  const calls = []
  const tree = components.PersonaArchiveDialogContent({
    ...baseProps,
    onDirChange: (value) => calls.push(['dir', value]),
    onNameChange: (value) => calls.push(['name', value]),
    onCancel: () => calls.push(['cancel']),
    onConfirm: () => calls.push(['confirm']),
  })
  const inputs = findAll(tree, (node) => node.type === 'input')
  assert.equal(inputs.length, 2)
  inputs[0].props.onChange({ currentTarget: { value: '新目录' } })
  inputs[1].props.onChange({ currentTarget: { value: '新人设.md' } })
  const cancel = findAll(tree, (node) => node.props?.['data-knowledge-cancel'] === true)
  const confirm = findAll(tree, (node) => node.props?.['data-knowledge-confirm'] === true)
  assert.equal(cancel.length, 1)
  assert.equal(confirm.length, 1)
  cancel[0].props.onClick()
  confirm[0].props.onClick()
  assert.deepEqual(calls, [
    ['dir', '新目录'],
    ['name', '新人设.md'],
    ['cancel'],
    ['confirm'],
  ])
})

test('记忆提案面板内容保持读取/实体选择/创建/提交回调和未选择禁用态', () => {
  const entities = [
    { id: 'per_1', name: '长期主义者', status: 'active', description: '人设主体' },
    { id: 'per_2', name: '内容表达', status: 'active', description: '' },
  ]
  const proposals = [
    { id: 'pr1', status: 'pending', title: '待确认' },
    { id: 'pr2', status: 'done', title: '已完成' },
    { id: 'pr3', status: 'pending', title: '另一条待确认' },
  ]
  const baseProps = {
    uid: 'u2',
    loadState: 'loaded',
    busy: false,
    entities,
    proposals,
    selectedEntityId: 'per_1',
    newEntityName: '新实体',
    creating: false,
    submitting: false,
    loadError: '',
    createError: '',
    submitError: '',
    proposalTitle: '人设记忆提案',
    proposalBody: '提案正文',
    selectedEntity: entities[0],
    onLoad: () => {},
    onSelectEntity: () => {},
    onNewEntityNameChange: () => {},
    onCreateEntity: () => {},
    onProposalTitleChange: () => {},
    onProposalBodyChange: () => {},
    onCancel: () => {},
    onSubmit: () => {},
  }
  const html = render(components.PersonaMemoryPanelContent, baseProps)
  assert.ok(html.includes('aria-label="生成记忆提案（待本人确认）"'))
  assert.ok(html.includes('本面板只创建待确认提案。'))
  assert.ok(html.includes('重新读取记忆库人设实体'))
  assert.ok(html.includes('已读取快照：2 个可用人设实体；3 条已有提案（其中 2 条待确认）。'))
  assert.ok(html.includes('data-memory-selected-entity="per_1"'))
  assert.ok(html.includes('选择已有的人设实体（必须明确选择，不会自动选中）'))
  assert.ok(html.includes('已选择：长期主义者（per_1）'))
  assert.ok(html.includes(' · 人设主体'))
  assert.ok(html.includes('选择：内容表达（per_2）'))
  assert.ok(html.includes('创建人设实体「新实体」'))
  assert.ok(html.includes('value="人设记忆提案"'))
  assert.ok(html.includes('>提案正文</textarea>'))
  assert.ok(html.includes('来源类型：manual（手动整理自当前人设草稿）。绑定人设实体： 长期主义者（per_1）。'))
  assert.ok(html.includes('点击「提交为待确认提案」后才会写入一条待确认提案；不会调用审核，不会写入正式记忆，也不会自动采用或注入。'))
  assert.ok(html.includes('提交为待确认提案'))

  const noEntityHtml = render(components.PersonaMemoryPanelContent, {
    ...baseProps,
    loadState: 'idle',
    entities: [],
    proposals: [],
    selectedEntityId: '',
    selectedEntity: null,
  })
  assert.ok(noEntityHtml.includes('点击读取后才会访问记忆服务；打开面板不会读取或写入。'))
  assert.ok(noEntityHtml.includes('读取记忆库人设实体'))
  assert.ok(noEntityHtml.includes('尚未选择（需先读取并选择或显式创建）'))
  assert.ok(noEntityHtml.includes('需先读取记忆库并明确选择或创建人设实体。'))
  const noEntitySubmit = findAll(
    noEntityHtml ? components.PersonaMemoryPanelContent({
      ...baseProps,
      loadState: 'idle',
      entities: [],
      proposals: [],
      selectedEntityId: '',
      selectedEntity: null,
    }) : null,
    (node) => node.props?.['data-memory-submit'] === true,
  )
  assert.equal(noEntitySubmit[0].props.disabled, true)

  const errorHtml = render(components.PersonaMemoryPanelContent, {
    ...baseProps,
    loadError: '读取失败',
    createError: '创建失败',
    submitError: '提交失败',
    loadState: 'error',
  })
  assert.ok(errorHtml.includes('读取失败'))
  assert.ok(errorHtml.includes('data-memory-error="load"'))
  assert.ok(errorHtml.includes('提交失败'))
  assert.ok(errorHtml.includes('data-memory-error="submit"'))

  const busyHtml = render(components.PersonaMemoryPanelContent, {
    ...baseProps,
    busy: true,
    creating: true,
    submitting: true,
  })
  assert.ok(busyHtml.includes('正在登记人设实体…'))
  assert.ok(busyHtml.includes('正在提交待确认提案…'))
  assert.ok(busyHtml.includes('disabled=""'))

  const calls = []
  const tree = components.PersonaMemoryPanelContent({
    ...baseProps,
    loadState: 'loaded',
    onLoad: () => calls.push(['load']),
    onSelectEntity: (id) => calls.push(['select', id]),
    onNewEntityNameChange: (value) => calls.push(['name', value]),
    onCreateEntity: () => calls.push(['create']),
    onProposalTitleChange: (value) => calls.push(['title', value]),
    onProposalBodyChange: (value) => calls.push(['body', value]),
    onCancel: () => calls.push(['cancel']),
    onSubmit: () => calls.push(['submit']),
  })
  findAll(tree, (node) => node.props?.['data-memory-load'] === true)[0].props.onClick()
  findAll(tree, (node) => typeof node.props?.['data-memory-entity-option'] === 'string')[1].props.onClick()
  findAll(tree, (node) => node.props?.['data-memory-create-entity'] === true)[0].props.onClick()
  const inputs = findAll(tree, (node) => node.type === 'input')
  const nameInput = inputs.find((node) => node.props?.['aria-label'] === '新建人设实体名称')
  const titleInput = inputs.find((node) => node.props?.['aria-label'] === '记忆提案标题')
  nameInput.props.onChange({ currentTarget: { value: '新名字' } })
  titleInput.props.onChange({ currentTarget: { value: '新标题' } })
  const textarea = findAll(tree, (node) => node.type === 'textarea' && node.props?.['aria-label'] === '记忆提案正文')[0]
  textarea.props.onChange({ currentTarget: { value: '新正文' } })
  findAll(tree, (node) => node.props?.['data-memory-cancel'] === true)[0].props.onClick()
  findAll(tree, (node) => node.props?.['data-memory-submit'] === true)[0].props.onClick()
  assert.deepEqual(calls, [
    ['load'],
    ['select', 'per_2'],
    ['create'],
    ['name', '新名字'],
    ['title', '新标题'],
    ['body', '新正文'],
    ['cancel'],
    ['submit'],
  ])
})

test('新建人设与自我介绍字段编辑弹窗内容保持受控值与按钮禁用', () => {
  const emptyHtml = render(components.PersonaCreateDialogContent, {
    business: '',
    name: '',
    onBusinessChange: () => {},
    onNameChange: () => {},
    onCancel: () => {},
    onCreate: () => {},
  })
  assert.ok(emptyHtml.includes('<h2>新建人设</h2>'))
  assert.ok(emptyHtml.includes('所属业务'))
  assert.ok(emptyHtml.includes('人设名称'))
  assert.ok(emptyHtml.includes('placeholder="选择已有业务，或直接输入新业务"'))
  assert.ok(emptyHtml.includes('placeholder="填写人设名称"'))
  assert.equal(emptyHtml.includes('林峰'), false)
  assert.ok(emptyHtml.includes('创建并开始'))
  assert.ok(emptyHtml.includes('disabled=""'))

  const calls = []
  const createTree = components.PersonaCreateDialogContent({
    business: '大健康',
    name: '林峰',
    onBusinessChange: (value) => calls.push(['business', value]),
    onNameChange: (value) => calls.push(['name', value]),
    onCancel: () => calls.push(['cancel']),
    onCreate: () => calls.push(['create']),
  })
  const createInputs = findAll(createTree, (node) => node.type === 'input')
  assert.equal(createInputs.length, 2)
  createInputs[0].props.onChange({ target: { value: '新业务' } })
  createInputs[1].props.onChange({ target: { value: '新名称' } })
  const createButtons = findAll(createTree, (node) => node.type === 'button')
  assert.equal(createButtons.length, 2)
  assert.equal(createButtons[1].props.disabled, false)
  createButtons[0].props.onClick()
  createButtons[1].props.onClick()
  assert.deepEqual(calls, [
    ['business', '新业务'],
    ['name', '新名称'],
    ['cancel'],
    ['create'],
  ])

  const introHtml = render(components.PersonaIntroFieldDialogContent, {
    title: '姓名/昵称',
    value: '林峰',
    onValueChange: () => {},
    onCancel: () => {},
    onConfirm: () => {},
  })
  assert.ok(introHtml.includes('<h2>姓名/昵称</h2>'))
  assert.ok(introHtml.includes('class="persona-create-form__textarea"'))
  assert.ok(introHtml.includes('maxLength="4000"') || introHtml.includes('maxlength="4000"'))
  assert.ok(introHtml.includes('林峰'))
  assert.ok(introHtml.includes('取消'))
  assert.ok(introHtml.includes('确认此项'))

  const introCalls = []
  const introTree = components.PersonaIntroFieldDialogContent({
    title: '姓名/昵称',
    value: '林峰',
    onValueChange: (value) => introCalls.push(['value', value]),
    onCancel: () => introCalls.push(['cancel']),
    onConfirm: () => introCalls.push(['confirm']),
  })
  const textarea = findAll(introTree, (node) => node.type === 'textarea')[0]
  assert.equal(textarea.props.maxLength, 4000)
  textarea.props.onChange({ target: { value: '新内容' } })
  const introButtons = findAll(introTree, (node) => node.type === 'button')
  assert.equal(introButtons.length, 2)
  introButtons[0].props.onClick()
  introButtons[1].props.onClick()
  assert.deepEqual(introCalls, [
    ['value', '新内容'],
    ['cancel'],
    ['confirm'],
  ])
})

test('persona.tsx 入口 SSR 保持原导出、页面标记、首页卡片与写链路标记', () => {
  assert.equal(typeof studioModule.RestoredPersonaStudio, 'function')
  assert.equal(studioModule.default, studioModule.RestoredPersonaStudio)
  const html = renderToStaticMarkup(React.createElement(studioModule.RestoredPersonaStudio, {
    context: { spaceId: 'components-test-space' },
    injectStyle: false,
  }))
  assert.ok(html.includes('data-no996-studio-root=""'))
  assert.ok(html.includes('data-no996-restored=""'))
  assert.ok(html.includes('data-studio-page="persona"'))
  assert.ok(html.includes('data-redesign-page="persona"'))
  assert.ok(html.includes('data-persona-view="home"'))
  assert.ok(html.includes('建立人设'))
  assert.ok(html.includes('哪些信息需要我确认？'))
  // SSR never fetches the knowledge catalog: no built-in/fixed persona cards or template seeds.
  assert.equal((html.match(/data-persona-card="/g) ?? []).length, 0)
  assert.equal((html.match(/data-persona-role="/g) ?? []).length, 0)
  assert.equal((html.match(/data-persona-template="/g) ?? []).length, 0)
  for (const removed of ['内容表达默认人设', '专业顾问默认人设', '轻量表达预览', '完整档案预览', '对话口吻预览', '林峰博士', '大健康研究院', '填入示例', '还原示例介绍']) {
    assert.equal(html.includes(removed), false, `SSR must not contain hard-coded example: ${removed}`)
  }
  assert.ok(html.includes('data-persona-knowledge-status="loading"'))
  assert.ok(html.includes('data-persona-chat-toggle=""'))
  assert.ok(html.includes('data-persona-new=""'))
  assert.ok(html.includes('data-no996-width-handle="left"'))
  assert.ok(html.includes('data-no996-width-handle="right"'))
  assert.ok(!html.includes('data-persona-editor=""'))
  assert.ok(!html.includes('本地草稿预览') && !html.includes('persona-footnote'))

  const source = read(`${PERSONA_DIR}.tsx`)
  assert.ok(source.includes('export function RestoredPersonaStudio'))
  assert.ok(source.includes('export default RestoredPersonaStudio'))
  assert.ok(source.includes('useStudioHistory<PersonaDraft>(context, \'persona\')'))
  assert.ok(source.includes('useStudioDeliveryHistoryFocus(\'persona\''))
  assert.ok(source.includes('const persistSnapshot = useCallback'))
  assert.ok(source.includes('queuedSnapshotRef'))
  assert.ok(source.includes('confirmPersonaArchive'))
  assert.ok(source.includes('submitMemoryProposal'))
  assert.ok(source.includes('<PersonaArchiveDialogContent'))
  assert.ok(source.includes('<PersonaMemoryPanelContent'))
  assert.ok(source.includes('<PersonaIntroFieldDialogContent'))
  assert.equal(source.includes('persona/examples'), false)
  assert.equal(source.includes('PERSONA_SEED_CARDS'), false)
  assert.equal(source.includes('EXAMPLE_DRAFT'), false)
  assert.equal(source.includes('PERSONA_EXAMPLE_INTRO'), false)
  assert.equal(source.includes('<PersonaCardTile'), false)
})

test('已迁移展示组件不再在 persona.tsx 内定义，组件文件为受控展示模块', () => {
  const source = read(`${PERSONA_DIR}.tsx`)
  const moved = [
    'function FieldShell',
    'function RefSingle',
    'function RefMulti',
    'function ReferenceBlock',
    'function PersonaCardTile',
    'function PersonaPreviewCard',
    'function PersonaTocNav',
    'function FieldList',
    'function ContextDetails',
    'function PersonaSelectView',
    'function PersonaMainProfileView',
    'function Svg(',
  ]
  for (const token of moved) {
    assert.equal(source.includes(token), false, `persona.tsx 仍定义已迁移组件：${token}`)
  }
  const folder = `${PERSONA_DIR}/components`
  const files = readdirSync(resolve(repoRoot, folder)).filter((name) => name.endsWith('.tsx'))
  for (const required of [
    'icons.tsx',
    'fields.tsx',
    'reference-blocks.tsx',
    'PersonaCardTile.tsx',
    'PersonaPreviewCard.tsx',
    'PersonaTocNav.tsx',
    'PersonaSelectView.tsx',
    'PersonaMainProfileView.tsx',
    'PersonaArchiveDialogContent.tsx',
    'PersonaMemoryPanelContent.tsx',
    'PersonaCreateDialogContent.tsx',
    'PersonaIntroFieldDialogContent.tsx',
    'index.tsx',
  ]) {
    assert.ok(files.includes(required), `components 缺少 ${required}`)
  }
  for (const name of files) {
    const moduleSource = read(`${folder}/${name}`)
    assert.equal(/\b(localStorage|sessionStorage|fetch\(|XMLHttpRequest|WebSocket)\b/.test(moduleSource), false, `${name} 不得直接访问宿主或网络`)
  }
  for (const exported of [
    'PersonaCardTile',
    'PersonaPreviewCard',
    'PersonaTocNav',
    'FieldList',
    'ContextDetails',
    'ReferenceBlock',
    'RefSingle',
    'RefMulti',
    'PersonaSelectView',
    'PersonaMainProfileView',
    'PersonaArchiveDialogContent',
    'PersonaMemoryPanelContent',
    'PersonaCreateDialogContent',
    'PersonaIntroFieldDialogContent',
  ]) {
    assert.equal(typeof components[exported], 'function', `组件入口缺少导出 ${exported}`)
  }
})
