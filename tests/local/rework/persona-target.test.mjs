/**
 * Persona targeting: intro, template-copy draft and archive field rows.
 * Pure draft/orchestration and SSR contract with synthetic actions only.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'
import {
  PERSONA_TARGET_EXCERPT_MAX,
  buildPersonaTargetDraftText,
  normalizePersonaTargetExcerpt,
  normalizePersonaTargetSource,
  personaTargetMetaOf,
  readPersonaTargetSelection,
} from '../../../plugins/workbench-brand/src/client/studios/restored/persona/target-draft.ts'
import { handoffPersonaTarget } from '../../../plugins/workbench-brand/src/client/studios/restored/persona/target-handoff.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const readSource = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

async function loadTsx(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    loader: { '.css': 'text' },
    plugins: [visualUiStub()],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const introModule = await loadTsx('plugins/workbench-brand/src/client/studios/restored/persona/views/PersonaIntroCard.tsx')
const documentModule = await loadTsx('plugins/workbench-brand/src/client/studios/restored/persona/views/PersonaDocumentDraftEditor.tsx')
const fieldModule = await loadTsx('plugins/workbench-brand/src/client/studios/restored/persona/views/PersonaArchiveFieldRow.tsx')
const studioModule = await loadTsx('plugins/workbench-brand/src/client/studios/restored/persona.tsx')

test('persona excerpts preserve safe paragraph breaks, strip NUL and bound by code point', () => {
  assert.deepEqual(normalizePersonaTargetExcerpt('  第一句\r\n\r\n\r\n  第二句 \u0000 \n'), {
    text: '第一句\n\n  第二句',
    truncated: false,
  })
  assert.deepEqual(normalizePersonaTargetExcerpt('字'.repeat(PERSONA_TARGET_EXCERPT_MAX)), {
    text: '字'.repeat(PERSONA_TARGET_EXCERPT_MAX),
    truncated: false,
  })
  const emoji = normalizePersonaTargetExcerpt('😀'.repeat(PERSONA_TARGET_EXCERPT_MAX + 4))
  assert.equal(emoji.truncated, true)
  assert.equal(normalizePersonaTargetSource(' 甲。\r\n\r\n\r\n 乙。 \u0000 \n'), '甲。\n\n 乙。')
  assert.equal(normalizePersonaTargetSource(null), '')
  assert.equal([...emoji.text].length, PERSONA_TARGET_EXCERPT_MAX + 1)
  assert.equal(emoji.text, `${'😀'.repeat(PERSONA_TARGET_EXCERPT_MAX)}…`)
  assert.deepEqual(normalizePersonaTargetExcerpt(null), { text: '', truncated: false })
})

test('textarea selection reader accepts only a valid forward range and trims it', () => {
  assert.equal(readPersonaTargetSelection('我是茶店店长', 0, 2), '我是')
  assert.equal(readPersonaTargetSelection('我是茶店店长', 2, 6), '茶店店长')
  assert.equal(readPersonaTargetSelection('我是茶店店长', 1, 1), '')
  assert.equal(readPersonaTargetSelection('我是茶店店长', 5, 2), '')
  assert.equal(readPersonaTargetSelection('我是茶店店长', -1, 2), '')
  assert.equal(readPersonaTargetSelection('我是茶店店长', 1, 99), '')
  assert.equal(readPersonaTargetSelection('我是茶店店长', 1.5, 3), '')
  assert.equal(readPersonaTargetSelection('我 是茶店店长', 1, 2), '')
  assert.equal(readPersonaTargetSelection('我是茶店店长', Number.NaN, 3), '')
})

test('intro and document drafts label selections vs whole text and preserve their boundary notes', () => {
  assert.equal(buildPersonaTargetDraftText({
    personaTitle: ' 茶店  主理人 ',
    target: { kind: 'intro', excerpt: ' 卖春茶礼盒 ', mode: 'selection' },
  }), [
    '〔指哪改｜建立人设 · 一句话自我介绍｜选段〕',
    '人设：茶店 主理人',
    '说明：只修改这段自我介绍；不代表已补全或确认人设档案。',
    '原文：卖春茶礼盒',
    '请只修改这里：',
  ].join('\n'))
  assert.equal(buildPersonaTargetDraftText({
    personaTitle: '   ',
    target: {
      kind: 'templateDraft',
      excerpt: '# 草稿\r\n\r\n\r\n段落\u0000',
      mode: 'whole',
    },
  }), [
    '〔指哪改｜建立人设 · 角色草稿（模板副本）｜整篇〕',
    '人设：人设草稿',
    '说明：仅修改本页角色草稿副本，不改知识库模板；归档仍需另行确认。',
    '原文：# 草稿\n\n段落',
    '请只修改这里：',
  ].join('\n'))
  assert.deepEqual(personaTargetMetaOf({ kind: 'templateDraft', excerpt: 'x', mode: 'selection' }), {
    label: '角色草稿（模板副本）',
    shortLabel: '角色草稿',
    scope: '选段',
    note: '说明：仅修改本页角色草稿副本，不改知识库模板；归档仍需另行确认。',
  })
})

test('archive field drafts map stable field labels and scopes without claiming confirmation or archive', () => {
  const selected = buildPersonaTargetDraftText({
    personaTitle: '轻量茶店',
    target: { kind: 'field', fieldKey: 'role', excerpt: ' 茶店店长 ', mode: 'selection' },
  })
  assert.equal(selected, [
    '〔指哪改｜建立人设 · 人设档案 · 职业身份｜选段〕',
    '人设：轻量茶店',
    '说明：只修改这一项人设信息；确认、归档与正式档案仍需你单独操作。',
    '原文：茶店店长',
    '请只修改这里：',
  ].join('\n'))
  const whole = buildPersonaTargetDraftText({
    personaTitle: '轻量茶店',
    target: { kind: 'field', fieldKey: 'clientObstacles', excerpt: '时间安排较紧', mode: 'whole' },
  })
  assert.ok(whole.startsWith('〔指哪改｜建立人设 · 人设档案 · 障碍｜整项〕\n'))
  assert.ok(whole.includes('\n原文：时间安排较紧\n请只修改这里：'))
  const long = buildPersonaTargetDraftText({
    personaTitle: '轻量茶店',
    target: {
      kind: 'field',
      fieldKey: 'industry',
      excerpt: '业'.repeat(PERSONA_TARGET_EXCERPT_MAX + 10),
      mode: 'whole',
    },
  })
  assert.ok(long.includes(`原文（节选）：${'业'.repeat(PERSONA_TARGET_EXCERPT_MAX)}…`))
  assert.ok(!/已保存|已确认|已归档|已上传|已发送|已改写/.test(selected + whole + long))
})

function fixture(options = {}) {
  const calls = []
  const unexpected = (name) => () => {
    calls.push([`unexpected-${name}`])
  }
  const actions = options.noActions ? undefined : {
    bringToConversation(handoff, handoffOptions) {
      calls.push(['bring', handoff, handoffOptions])
      if (options.throwBring) throw new Error('offline')
      return options.bringResult ?? true
    },
    notify(message, tone) {
      calls.push(['notify', message, tone])
    },
    saveCurrentVersion: unexpected('save'),
    archive: unexpected('archive'),
    confirm: unexpected('confirm'),
    send: unexpected('send'),
  }
  return {
    calls,
    deps: {
      actions,
      context: { spaceId: 'space-synthetic', projectId: 'project-synthetic' },
      personaTitle: options.personaTitle ?? ' 茶店  主理人 ',
      running: options.running ?? false,
      targetSessionId: 'targetSessionId' in options
        ? options.targetSessionId
        : 'session-verified-synthetic',
      getTargetText: options.getTargetText ?? ((target) => {
        if (target.kind === 'intro') return '我是茶店店长，卖春茶礼盒。'
        if (target.kind === 'templateDraft') return '# 角色草稿\n\n茶店店长'
        return target.fieldKey === 'role' ? '茶店店长' : ''
      }),
    },
  }
}

test('selected intro is handed off as rewrite intent without changing the draft or generating fields', async () => {
  const f = fixture()
  const target = {
    kind: 'intro',
    excerpt: ' 卖春茶礼盒 ',
    mode: 'selection',
  }
  const outcome = await handoffPersonaTarget(f.deps, target)
  assert.deepEqual(outcome, {
    ok: true,
    message: '已把修改位置和原文节选带到原生对话，尚未发送；请补充修改要求后自行发送。',
  })
  assert.deepEqual(f.calls.map(([kind]) => kind), ['bring', 'notify'])
  const handoff = f.calls[0][1]
  assert.equal(handoff.kind, 'no996-studio-handoff')
  assert.equal(handoff.pageId, 'persona')
  assert.equal(handoff.methodId, 'persona-targeted-selection')
  assert.equal(handoff.mode, 'rewrite')
  assert.equal(handoff.title, '茶店 主理人 · 一句话自我介绍')
  assert.equal(handoff.spaceId, 'space-synthetic')
  assert.equal(handoff.projectId, 'project-synthetic')
  assert.deepEqual(handoff.selectedItemIds, ['persona-intro'])
  assert.equal(handoff.targetItemId, 'persona-intro')
  assert.deepEqual(handoff.items, [{ id: 'persona-intro', text: '一句话自我介绍：卖春茶礼盒' }])
  assert.equal(handoff.draftText, [
    '〔指哪改｜建立人设 · 一句话自我介绍｜选段〕',
    '人设：茶店 主理人',
    '说明：只修改这段自我介绍；不代表已补全或确认人设档案。',
    '原文：卖春茶礼盒',
    '请只修改这里：',
  ].join('\n'))
  assert.equal(handoff.form.topic, handoff.draftText)
  assert.deepEqual(f.calls[0][2], { targetSessionId: 'session-verified-synthetic' })
  assert.equal(f.calls[1][2], 'success')
  assert.equal(f.calls.some(([kind]) => kind.startsWith('unexpected-')), false)
  assert.deepEqual(target, { kind: 'intro', excerpt: ' 卖春茶礼盒 ', mode: 'selection' })
})

test('whole template-copy draft is bounded, uses readable fallback title and does not touch knowledge templates', async () => {
  const long = '文'.repeat(PERSONA_TARGET_EXCERPT_MAX + 12)
  const f = fixture({ personaTitle: '   ', getTargetText: () => long })
  const outcome = await handoffPersonaTarget(f.deps, {
    kind: 'templateDraft',
    excerpt: long,
    mode: 'whole',
  })
  assert.equal(outcome.ok, true)
  const handoff = f.calls[0][1]
  assert.equal(handoff.title, '人设草稿 · 角色草稿')
  assert.equal(handoff.pageId, 'persona')
  assert.equal(handoff.mode, 'rewrite')
  assert.deepEqual(handoff.selectedItemIds, ['persona-template-draft'])
  assert.equal(handoff.targetItemId, 'persona-template-draft')
  const bounded = `${'文'.repeat(PERSONA_TARGET_EXCERPT_MAX)}…`
  assert.deepEqual(handoff.items, [{ id: 'persona-template-draft', text: `角色草稿（模板副本）：${bounded}` }])
  assert.ok(handoff.draftText.startsWith('〔指哪改｜建立人设 · 角色草稿（模板副本）｜整篇〕\n'))
  assert.ok(handoff.draftText.includes('仅修改本页角色草稿副本，不改知识库模板'))
  assert.ok(handoff.draftText.includes(`原文（节选）：${bounded}\n请只修改这里：`))
  assert.equal(f.calls.some(([kind]) => kind.startsWith('unexpected-')), false)
})

test('selected archive field carries only that field identity and excerpt without confirming or archiving', async () => {
  const f = fixture({ personaTitle: '轻量茶店' })
  const outcome = await handoffPersonaTarget(f.deps, {
    kind: 'field',
    fieldKey: 'role',
    excerpt: ' 茶店店长 ',
    mode: 'selection',
  })
  assert.equal(outcome.ok, true)
  assert.deepEqual(f.calls.map(([kind]) => kind), ['bring', 'notify'])
  const handoff = f.calls[0][1]
  assert.equal(handoff.title, '轻量茶店 · 职业身份')
  assert.equal(handoff.pageId, 'persona')
  assert.equal(handoff.mode, 'rewrite')
  assert.deepEqual(handoff.selectedItemIds, ['persona-field-role'])
  assert.equal(handoff.targetItemId, 'persona-field-role')
  assert.deepEqual(handoff.items, [{ id: 'persona-field-role', text: '人设档案 · 职业身份：茶店店长' }])
  assert.ok(handoff.draftText.startsWith('〔指哪改｜建立人设 · 人设档案 · 职业身份｜选段〕\n'))
  assert.ok(handoff.draftText.includes('确认、归档与正式档案仍需你单独操作'))
  assert.ok(handoff.draftText.includes('\n原文：茶店店长\n请只修改这里：'))
  assert.equal(f.calls.some(([kind]) => kind.startsWith('unexpected-')), false)
})

test('running AI, missing host and malformed or empty targets refuse without handoff', async () => {
  const valid = { kind: 'intro', excerpt: '卖春茶礼盒', mode: 'selection' }
  const cases = [
    [fixture({ running: true }), valid],
    [fixture({ noActions: true }), valid],
    [fixture({ targetSessionId: '' }), valid],
    [fixture({ targetSessionId: null }), valid],
    [fixture(), { ...valid, kind: 'module' }],
    [fixture(), { ...valid, mode: 'generate' }],
    [fixture(), { ...valid, excerpt: ' \n ' }],
    [fixture(), { ...valid, excerpt: null }],
    [fixture(), { kind: 'field', excerpt: '店长', mode: 'selection' }],
    [fixture(), { kind: 'field', fieldKey: 'not-a-field', excerpt: '店长', mode: 'selection' }],
    [fixture(), { kind: 'field', fieldKey: 1, excerpt: '店长', mode: 'selection' }],
    [fixture(), null],
  ]
  for (const [f, target] of cases) {
    const outcome = await handoffPersonaTarget(f.deps, target)
    assert.equal(outcome.ok, false)
    assert.ok(outcome.message.length > 0)
    assert.equal(f.calls.length, 0, 'refused input must not call host or unintended actions')
  }
})

test('latest intro, template draft and archive field values decide membership and paragraph normalization', async () => {
  const intro = fixture({
    getTargetText: () => '新版介绍。\r\n\r\n\r\n  只改这句。  \r\n',
  })
  const introOutcome = await handoffPersonaTarget(intro.deps, {
    kind: 'intro', excerpt: ' 只改这句。 ', mode: 'selection',
  })
  assert.equal(introOutcome.ok, true)
  assert.ok(intro.calls[0][1].draftText.includes('\n原文：只改这句。\n请只修改这里：'))

  const template = fixture({
    getTargetText: (target) => {
      assert.equal(target.kind, 'templateDraft')
      return '第一段。\r\n\r\n\r\n第二段。   \r\n'
    },
  })
  const templateOutcome = await handoffPersonaTarget(template.deps, {
    kind: 'templateDraft',
    excerpt: ' 第一段。\r\n\r\n\r\n第二段。 ',
    mode: 'whole',
  })
  assert.equal(templateOutcome.ok, true)
  const templateHandoff = template.calls[0][1]
  assert.ok(templateHandoff.draftText.includes('\n原文：第一段。\n\n第二段。\n请只修改这里：'))
  assert.deepEqual(templateHandoff.items, [{
    id: 'persona-template-draft',
    text: '角色草稿（模板副本）：第一段。\n\n第二段。',
  }])

  const field = fixture({
    getTargetText: (target) => {
      assert.equal(target.kind, 'field')
      assert.equal(target.fieldKey, 'role')
      return '职业身份：茶店店长，负责选品。'
    },
  })
  const fieldOutcome = await handoffPersonaTarget(field.deps, {
    kind: 'field', fieldKey: 'role', excerpt: '负责选品', mode: 'selection',
  })
  assert.equal(fieldOutcome.ok, true)
  assert.deepEqual(field.calls[0][1].items, [{
    id: 'persona-field-role',
    text: '人设档案 · 职业身份：负责选品',
  }])
})

test('changed, removed, blank, unreadable or NUL-only persona targets fail before host calls', async () => {
  const cases = [
    {
      name: 'edited intro', target: { kind: 'intro', excerpt: '旧一句介绍', mode: 'selection' },
      options: { getTargetText: () => '全新的一段自我介绍。' }, message: /所选人设文字已变化/,
    },
    {
      name: 'old whole template draft',
      target: { kind: 'templateDraft', excerpt: '旧版模板草稿全文', mode: 'whole' },
      options: { getTargetText: () => '新版模板草稿全文' }, message: /所选人设文字已变化/,
    },
    {
      name: 'field removed or cleared',
      target: { kind: 'field', fieldKey: 'role', excerpt: '茶店店长', mode: 'selection' },
      options: { getTargetText: () => '   ' }, message: /不存在或为空/,
    },
    {
      name: 'NUL-only excerpt',
      target: { kind: 'intro', excerpt: '\u0000\u0000', mode: 'selection' },
      options: {}, message: /不存在或为空/,
    },
    {
      name: 'unreadable target text',
      target: { kind: 'intro', excerpt: '店长', mode: 'selection' },
      options: { getTargetText: () => { throw new Error('unavailable') } }, message: /无法核对当前人设文字/,
    },
  ]
  for (const entry of cases) {
    const f = fixture(entry.options)
    const outcome = await handoffPersonaTarget(f.deps, entry.target)
    assert.equal(outcome.ok, false, entry.name)
    assert.match(outcome.message, entry.message, entry.name)
    assert.equal(f.calls.length, 0, `${entry.name} must not call host or notify`)
  }
})

test('host rejection or thrown handoff reports failure without saving, confirming, archiving or sending', async () => {
  for (const options of [{ bringResult: false }, { throwBring: true }]) {
    const f = fixture(options)
    const outcome = await handoffPersonaTarget(f.deps, {
      kind: 'intro',
      excerpt: '卖春茶礼盒',
      mode: 'selection',
    })
    assert.equal(outcome.ok, false)
    assert.match(outcome.message, /保持不变/)
    assert.deepEqual(f.calls.map(([kind]) => kind), ['bring', 'notify'])
    assert.equal(f.calls[1][2], 'info')
    assert.ok(!/已带到|已发送|已保存|已确认|已归档/.test(f.calls[1][1]))
    assert.equal(f.calls.some(([kind]) => kind.startsWith('unexpected-')), false)
  }
})

const noop = () => {}

function renderIntro(props = {}) {
  return renderToStaticMarkup(React.createElement(introModule.PersonaIntroCard, {
    introText: '我是茶店店长，卖春茶礼盒。',
    aiState: 'idle',
    aiMessage: '',
    onIntroChange: noop,
    onClear: noop,
    onGenerate: noop,
    ...props,
  }))
}

function renderDocument(props = {}) {
  return renderToStaticMarkup(React.createElement(documentModule.PersonaDocumentDraftEditor, {
    documentDraft: {
      content: '# 角色草稿\n\n茶店店长',
      sourceRel: 'templates/tea.md',
      sourceHash: 'hash-synthetic',
      sourceLibraryId: 'lib-1',
      sourceTitle: '茶店模板',
    },
    archiveBusy: false,
    onNewDraft: noop,
    onOpenArchive: noop,
    onContentChange: noop,
    ...props,
  }))
}

function renderField(props = {}) {
  return renderToStaticMarkup(React.createElement(fieldModule.PersonaArchiveFieldRow, {
    label: '职业身份',
    fieldKey: 'role',
    value: '茶店店长',
    pending: false,
    confirmed: true,
    source: '来自你的描述',
    targetDisabled: false,
    onEditField: noop,
    ...props,
  }))
}

function pickButton(html, kind) {
  return html.match(new RegExp(`<button[^>]*data-persona-target-pick="${kind}"[^>]*>`))?.[0] ?? ''
}

test('SSR: intro card keeps controlled textarea/actions and hides targeting without callback', () => {
  const plain = renderIntro({ introText: '<script>旧介绍</script>' })
  assert.ok(plain.includes('data-persona-intro-input=""'))
  assert.ok(plain.includes('aria-label="自我介绍"'))
  assert.ok(plain.includes('用几句话介绍自己或这个角色，可留空稍后再写。'))
  assert.ok(plain.includes('&lt;script&gt;旧介绍&lt;/script&gt;'))
  assert.equal(plain.includes('<script>旧介绍</script>'), false)
  assert.ok(plain.includes('清空'))
  assert.ok(plain.includes('AI 补全人设'))
  assert.equal(plain.includes('data-persona-target-pick='), false)
  assert.equal(plain.includes('data-persona-target-note='), false)

  const never = async () => ({ ok: true, message: 'never' })
  const active = renderIntro({ onTarget: never })
  assert.ok(pickButton(active, 'intro').includes('aria-label="指哪改：一句话自我介绍"'))
  assert.equal(pickButton(active, 'intro').includes('disabled=""'), false)
  assert.ok(active.includes('指哪改'))
  assert.ok(active.includes('清空'))
  assert.ok(active.includes('AI 补全人设'))
  assert.equal(active.includes('data-persona-target-note='), false)

  const busy = renderIntro({ targetDisabled: true, onTarget: never })
  assert.ok(pickButton(busy, 'intro').includes('disabled=""'))
  const waiting = renderIntro({ targetBusy: true, onTarget: never })
  assert.ok(pickButton(waiting, 'intro').includes('disabled=""'))
  assert.ok(waiting.includes('我是茶店店长，卖春茶礼盒。'))
  assert.ok(waiting.includes('清空'))
  const empty = renderIntro({ introText: ' \n ', onTarget: never })
  assert.ok(pickButton(empty, 'intro').includes('disabled=""'))
})

test('SSR: template-copy draft keeps controls and disables targeting when empty, busy or archiving', () => {
  const plain = renderDocument()
  assert.ok(plain.includes('data-persona-document-draft=""'))
  assert.ok(plain.includes('data-persona-document-input=""'))
  assert.ok(plain.includes('aria-label="角色草稿 Markdown"'))
  assert.ok(plain.includes('茶店模板'))
  assert.ok(plain.includes('新建空白草稿'))
  assert.ok(plain.includes('归档为正式角色…'))
  assert.equal(plain.includes('data-persona-target-pick='), false)
  assert.equal(plain.includes('data-persona-target-note='), false)

  const never = async () => ({ ok: true, message: 'never' })
  const active = renderDocument({ onTarget: never })
  assert.ok(pickButton(active, 'templateDraft').includes('aria-label="指哪改：角色草稿 Markdown"'))
  assert.equal(pickButton(active, 'templateDraft').includes('disabled=""'), false)
  assert.ok(active.includes('归档为正式角色…'))
  assert.ok(active.includes('新建空白草稿'))
  assert.equal(active.includes('data-persona-target-note='), false)

  for (const props of [
    { targetDisabled: true, onTarget: never },
    { targetBusy: true, onTarget: never },
    { archiveBusy: true, onTarget: never },
    {
      documentDraft: {
        content: '   ',
        sourceRel: 'templates/tea.md',
        sourceHash: 'hash-synthetic',
        sourceLibraryId: 'lib-1',
        sourceTitle: '茶店模板',
      },
      onTarget: never,
    },
  ]) {
    assert.ok(pickButton(renderDocument(props), 'templateDraft').includes('disabled=""'))
  }
})

test('SSR: archive field row preserves status/value/edit and gates targeting on content and availability', () => {
  const plain = renderField()
  assert.ok(plain.includes('data-persona-field="职业身份"'))
  assert.ok(plain.includes('data-persona-field-edit="role"'))
  assert.ok(plain.includes('aria-label="编辑职业身份"'))
  assert.ok(plain.includes('class="persona-field-tag is-done">已确认'))
  assert.ok(plain.includes('来自你的描述'))
  assert.ok(plain.includes('<p class="persona-intro-field__value">茶店店长</p>'))
  assert.equal(plain.includes('data-persona-target-pick='), false)
  assert.equal(plain.includes('data-persona-target-note='), false)

  const never = async () => ({ ok: true, message: 'never' })
  const active = renderField({ onTarget: never })
  const button = pickButton(active, 'field')
  assert.ok(button.includes('aria-label="指哪改：职业身份"'))
  assert.ok(button.includes('data-persona-target-field="role"'))
  assert.equal(button.includes('disabled=""'), false)
  assert.ok(active.includes('指哪改'))
  assert.ok(active.includes('aria-label="编辑职业身份"'))
  assert.equal(active.includes('data-persona-target-note='), false)

  const suggested = renderField({ confirmed: false, source: '', value: '可能是店长', onTarget: never })
  assert.ok(suggested.includes('补全示例 · 待确认'))

  for (const props of [
    { targetDisabled: true, onTarget: never },
    { targetBusy: true, onTarget: never },
    { pending: true, value: '待补充', onTarget: never },
    { value: '', onTarget: never },
  ]) {
    assert.ok(pickButton(renderField(props), 'field').includes('disabled=""'))
  }
})

test('SSR: persona page wires targeting to intro and current archive group only with a native host entry', () => {
  const base = { context: { spaceId: 'persona-target-space' }, injectStyle: false }
  const plain = renderToStaticMarkup(React.createElement(studioModule.RestoredPersonaStudio, base))
  assert.equal(plain.includes('data-persona-target-pick='), false)
  assert.equal(plain.includes('data-persona-target-note='), false)
  assert.ok(plain.includes('data-persona-field="所属行业"'))
  assert.equal((plain.match(/data-persona-field="/g) ?? []).length, 4)

  const wired = renderToStaticMarkup(React.createElement(studioModule.RestoredPersonaStudio, {
    ...base,
    actions: { bringToConversation: async () => true },
  }))
  assert.equal((wired.match(/data-persona-target-pick="intro"/g) ?? []).length, 1)
  assert.equal((wired.match(/data-persona-target-pick="field"/g) ?? []).length, 4)
  assert.ok(wired.includes('aria-label="指哪改：所属行业"'))
  assert.ok(wired.includes('data-persona-target-field="industry"'))
  assert.equal(wired.includes('data-persona-target-field="0"'), false)
  assert.ok(wired.includes('aria-label="指哪改：一句话自我介绍"'))
  assert.equal((wired.match(/data-persona-intro-tab="\d+"/g) ?? []).length, 3)
  assert.ok(wired.includes('data-persona-confirm-group-index="0"'))
  assert.equal(wired.includes('data-persona-target-note='), false)
})

test('wiring: persona reads three latest text sources and shares one busy lock while only target buttons wait', () => {
  const entry = readSource('plugins/workbench-brand/src/client/studios/restored/persona.tsx')
  for (const marker of [
    'const [targetHandoffBusy, setTargetHandoffBusy] = useState(false)',
    'const introTextRef = useRef(introText)',
    'const draftRef = useRef(draft)',
    'const documentDraftRef = useRef(documentDraft)',
    'const verifiedSessionRef = useRef<string | null>(null)',
    'const handoffBusyRef = useRef(false)',
    'const handlePersonaTarget = async (target: PersonaTarget)',
    'const runningNow = introRun.isBusy()',
    'const targetSessionId = verifiedSessionRef.current',
    'if (!targetSessionId) {',
    'if (handoffBusyRef.current || runningNow) {',
    'setTargetHandoffBusy(true)',
    'personaTitle: personaTitleOf(snapshotRef.current)',
    'targetSessionId,',
    'getTargetText: (nextTarget) => {',
    "if (nextTarget.kind === 'intro') return introTextRef.current",
    "if (nextTarget.kind === 'templateDraft') return documentDraftRef.current?.content ?? ''",
    'return fieldKey ? introValueOf(draftRef.current, fieldKey) : \'\'',
    'if (mountedRef.current) setTargetHandoffBusy(false)',
    'targetBusy={targetHandoffBusy}',
    'targetBusy: targetHandoffBusy,',
    'onVerifiedSession: recordVerifiedSession',
  ]) {
    assert.ok(entry.includes(marker), marker)
  }
  const runHook = readSource('plugins/workbench-brand/src/client/studios/restored/persona/hooks/usePersonaIntroRun.ts')
  for (const marker of [
    "actionId: 'persona:intro'",
    'if (outcome.sessionId) onVerifiedSession?.(outcome.sessionId)',
    'if (runId !== runSeqRef.current || !mountedRef.current) return',
  ]) {
    assert.ok(runHook.includes(marker), marker)
  }
  assert.equal((entry.match(/handoffBusyRef\.current = true/g) ?? []).length, 1)
  assert.equal((entry.match(/handoffBusyRef\.current = false/g) ?? []).length, 1)
  const workspace = readSource('plugins/workbench-brand/src/client/studios/restored/persona/views/PersonaWorkspaceView.tsx')
  for (const marker of [
    'readonly targetBusy?: boolean',
    'targetBusy = false',
    'targetBusy={targetBusy}',
  ]) {
    assert.ok(workspace.includes(marker), marker)
  }
  const childChecks = [
    ['views/PersonaIntroCard.tsx', [
      'readonly targetBusy?: boolean',
      'targetBusy = false',
      'disabled={targetDisabled || targetBusy || target.targeting || !introText.trim()}',
    ]],
    ['views/PersonaDocumentDraftEditor.tsx', [
      'readonly targetBusy?: boolean',
      'targetBusy = false',
      'disabled={targetDisabled || targetBusy || archiveBusy || target.targeting || !documentDraft.content.trim()}',
    ]],
    ['views/PersonaArchiveCard.tsx', [
      'readonly targetBusy?: boolean',
      'targetBusy = false',
      'targetBusy={targetBusy}',
    ]],
    ['views/PersonaArchiveFieldRow.tsx', [
      'readonly targetBusy?: boolean',
      'targetBusy = false',
      'if (!onTarget || targetDisabled || targetBusy || targeting || pending || !value) return',
      'disabled={targetDisabled || targetBusy || targeting || pending || !value}',
    ]],
  ]
  for (const [relative, markers] of childChecks) {
    const source = readSource(`plugins/workbench-brand/src/client/studios/restored/persona/${relative}`)
    for (const marker of markers) assert.ok(source.includes(marker), `${relative}: ${marker}`)
  }
  const orchestration = readSource('plugins/workbench-brand/src/client/studios/restored/persona/target-handoff.ts')
  assert.equal(/\b(setState|persistSnapshot|submitStudioAction|archive|fetch|localStorage)\s*\(/.test(orchestration), false)
  assert.equal(/\bwindow\.|\bdocument\.|\bactions\?*\.send\s*\(/.test(orchestration), false)
  assert.ok(orchestration.includes('getTargetText(target)'))
  assert.ok(orchestration.includes("methodId: 'persona-targeted-selection'"))
  assert.ok(orchestration.includes("mode: 'rewrite'"))
  assert.ok(orchestration.includes('targetSessionId'))
  assert.equal(orchestration.includes('fieldIndex'), false)
})
