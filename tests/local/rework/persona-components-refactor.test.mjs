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
import { visualUiStub } from './visual-ui-stub.mjs'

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
    plugins: [visualUiStub()],
    define: { 'process.env.NODE_ENV': '"production"' },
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

// Shared workbench-ui controls are forwardRef components; their element props
// carry the controlled callbacks injected by the persona views. Static SSR
// assertions above verify the real native controls rendered by those wrappers.
const sharedInputs = (tree) => findAll(
  tree,
  (node) => node.props?.type === 'text' && typeof node.props?.onChange === 'function',
)
const sharedTextArea = (tree, predicate) => findAll(
  tree,
  (node) => typeof node.props?.onChange === 'function' && predicate(node.props),
)[0]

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
  const inputs = sharedInputs(tree)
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
  const inputs = sharedInputs(tree)
  assert.equal(inputs.length, 2)
  const nameInput = inputs.find((node) => node.props?.['aria-label'] === '新建人设实体名称')
  const titleInput = inputs.find((node) => node.props?.['aria-label'] === '记忆提案标题')
  assert.ok(nameInput && titleInput)
  nameInput.props.onChange({ currentTarget: { value: '新名字' } })
  titleInput.props.onChange({ currentTarget: { value: '新标题' } })
  const textarea = sharedTextArea(tree, (nodeProps) => nodeProps?.['aria-label'] === '记忆提案正文')
  assert.equal(textarea.props?.['aria-label'], '记忆提案正文')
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

test('自我介绍字段编辑弹窗内容保持受控值与按钮禁用（新建人设旧弹窗已删）', () => {
  const introHtml = render(components.PersonaIntroFieldDialogContent, {
    title: '姓名/昵称',
    value: '林峰',
    onValueChange: () => {},
    onCancel: () => {},
    onConfirm: () => {},
  })
  assert.ok(introHtml.includes('<h2>姓名/昵称</h2>'))
  assert.ok(introHtml.includes('class="wb-textarea"'))
  assert.ok(introHtml.includes('data-persona-field-editor=""'))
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
  const textarea = sharedTextArea(introTree, (nodeProps) => nodeProps?.['data-persona-field-editor'] !== undefined)
  assert.equal(textarea.props.maxLength, 4000)
  textarea.props.onChange({ target: { value: '新内容' } })
  const introButtons = findAll(
    introTree,
    (node) => typeof node.props?.onClick === 'function'
      && (node.props.children === '取消' || node.props.children === '确认此项'),
  )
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
  // v4.2: the default page no longer renders a forced chat toggle; the official
  // right dock is opened on demand. PersonaAssistantHost still owns that hook.
  assert.equal(html.includes('data-persona-chat-toggle=""'), false)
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
  assert.ok(source.includes('<PersonaWorkspaceView'))
  assert.ok(source.includes('<PersonaOverlays'))
  const archiveHook = read(`${PERSONA_DIR}/hooks/usePersonaArchive.ts`)
  const memoryHook = read(`${PERSONA_DIR}/hooks/usePersonaMemoryProposal.ts`)
  const overlays = read(`${PERSONA_DIR}/views/PersonaOverlays.tsx`)
  assert.ok(archiveHook.includes('confirmPersonaArchive'))
  assert.ok(memoryHook.includes('submitMemoryProposal'))
  assert.ok(overlays.includes('<PersonaArchiveDialogContent'))
  assert.ok(overlays.includes('<PersonaMemoryPanelContent'))
  assert.ok(overlays.includes('<PersonaIntroFieldDialogContent'))
  assert.equal(source.includes('persona/examples'), false)
  assert.equal(source.includes('PERSONA_SEED_CARDS'), false)
  assert.equal(source.includes('EXAMPLE_DRAFT'), false)
  assert.equal(source.includes('PERSONA_EXAMPLE_INTRO'), false)
  assert.equal(source.includes('<PersonaCardTile'), false)
})

test('旧展示组件文件已删、保留组件为受控展示模块，persona.tsx 只走 intro 新版', () => {
  const source = read(`${PERSONA_DIR}.tsx`)
  const folder = `${PERSONA_DIR}/components`
  const files = readdirSync(resolve(repoRoot, folder)).filter((name) => name.endsWith('.tsx')).sort()
  assert.deepEqual(files, [
    'PersonaArchiveDialogContent.tsx',
    'PersonaIntroFieldDialogContent.tsx',
    'PersonaMemoryPanelContent.tsx',
    'icons.tsx',
    'index.tsx',
  ])
  for (const name of files) {
    const moduleSource = read(`${folder}/${name}`)
    assert.equal(/\b(localStorage|sessionStorage|fetch\(|XMLHttpRequest|WebSocket)\b/.test(moduleSource), false, `${name} 不得直接访问宿主或网络`)
  }
  for (const exported of [
    'PersonaArchiveDialogContent',
    'PersonaMemoryPanelContent',
    'PersonaIntroFieldDialogContent',
  ]) {
    assert.equal(typeof components[exported], 'function', `组件入口缺少导出 ${exported}`)
  }
  for (const removed of [
    'PersonaCardTile', 'PersonaPreviewCard', 'PersonaTocNav', 'PersonaSelectView', 'PersonaMainProfileView',
    'PersonaCreateDialogContent', 'FieldList', 'ContextDetails', 'ReferenceBlock', 'RefSingle', 'RefMulti', 'FieldShell',
  ]) {
    assert.equal(components[removed], undefined, `已删组件不应再导出：${removed}`)
  }
  for (const token of [
    'function FieldShell', 'function RefSingle', 'function RefMulti', 'function ReferenceBlock',
    'function PersonaCardTile', 'function PersonaPreviewCard', 'function PersonaTocNav',
    'function PersonaSelectView', 'function PersonaMainProfileView', 'function renderQuestionnaire',
    'function runPersonaSkill', 'function runPersonaAi', 'invalidateIntroRun', "actionId: 'persona:intro'",
  ]) {
    const expected = token === 'invalidateIntroRun'
    assert.equal(source.includes(token), expected, `persona.tsx 与新版预期不符：${token}`)
  }
  assert.ok(
    read(`${PERSONA_DIR}/hooks/usePersonaIntroRun.ts`).includes("actionId: 'persona:intro'"),
    'persona:intro execution lives in its extracted hook',
  )
})

test('人设档案只渲染当前页签的一组四项，三个页签可见且各自展示填写/确认进度', () => {
  const html = render(studioModule.RestoredPersonaStudio, {
    context: { spaceId: 'persona-tabs-test-space' },
    injectStyle: false,
  })
  assert.ok(html.includes('role="tablist"'))
  assert.ok(html.includes('data-persona-intro-tabs=""'))
  assert.deepEqual([...html.matchAll(/data-persona-intro-tab="(\d+)"/g)].map((match) => match[1]), ['0', '1', '2'])
  for (const label of ['个人基础信息', '目标用户画像', '用户特征']) {
    assert.ok(html.includes(`persona-intro-tab__label">${label}<`), `缺少页签 ${label}`)
  }
  const introTabButtons = [...html.matchAll(/<button[^>]*data-persona-intro-tab="\d+"[^>]*>/g)].map((match) => match[0])
  assert.equal(introTabButtons.length, 3)
  assert.equal(introTabButtons.filter((tag) => tag.includes('role="tab"')).length, 3)
  assert.equal(introTabButtons.filter((tag) => tag.includes('aria-selected="true"')).length, 1)
  assert.ok(html.includes('data-persona-intro-tab="0"') && html.includes('data-persona-intro-tab-active="true"'))
  // 首屏只渲染第一组 4 项，不再把三组 12 项全部铺开。
  assert.equal((html.match(/data-persona-intro-group="/g) ?? []).length, 1)
  assert.ok(html.includes('data-persona-intro-group="0"'))
  assert.ok(html.includes('data-persona-active-group="0"'))
  assert.equal((html.match(/data-persona-field="/g) ?? []).length, 4)
  for (const label of ['所属行业', '职业身份', '核心产品/服务', '业务特色']) {
    assert.ok(html.includes(`data-persona-field="${label}"`), `当前组缺少 ${label}`)
  }
  for (const label of ['年龄段', '客户单次消费水平', '地域', '职业特征', '现状', '困扰', '需求', '障碍']) {
    assert.equal(html.includes(`data-persona-field="${label}"`), false, `非当前组字段不应渲染：${label}`)
  }
  assert.ok(html.includes('data-persona-tab-confirmed="0"'))
  assert.ok(html.includes('data-persona-tab-filled="0"'))
  assert.ok(html.includes('data-persona-confirm-group-index="0"'))
  assert.equal(html.includes('data-persona-confirm-group-index="1"'), false)
  assert.equal(html.includes('data-persona-confirm-group-index="2"'), false)
  assert.equal(html.includes('data-persona-all-confirmed=""'), false)
})
