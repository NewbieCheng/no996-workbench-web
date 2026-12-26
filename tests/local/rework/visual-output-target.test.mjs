/**
 * Visual text-plan field targeting for OutputPane (template posters primary,
 * legacy visual text-plan routes). Pure/orchestration/SSR tests with synthetic
 * actions only; never invokes image generation, rewriting or sending.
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
  VISUAL_OUTPUT_TARGET_EXCERPT_MAX,
  buildVisualOutputTargetDraftText,
  isVisualOutputTargetPageId,
  normalizeVisualOutputTargetExcerpt,
  normalizeVisualOutputTargetSource,
  readVisualOutputTargetSelection,
  visualOutputPageLabel,
} from '../../../plugins/workbench-brand/src/client/studios/restored/visual/output-target.ts'
import { handoffVisualOutputTarget } from '../../../plugins/workbench-brand/src/client/studios/restored/visual/output-target-handoff.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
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

const fieldModule = await loadTsx('plugins/workbench-brand/src/client/studios/restored/visual/TargetedCandidateField.tsx')
const paneModule = await loadTsx('plugins/workbench-brand/src/client/studios/restored/visual/OutputPane.tsx')
const leftPaneModule = await loadTsx('plugins/workbench-brand/src/client/studios/restored/visual/VisualLeftPane.tsx')

test('normalizeVisualOutputTargetSource is lossless for length, preserves paragraphs and strips NUL/trailing blanks', () => {
  const long = '字'.repeat(VISUAL_OUTPUT_TARGET_EXCERPT_MAX + 240)
  const raw = `\u0000  第一段  \r\n\r\n\r\n  第二段\t \r\n${long}  \u0000`
  const source = normalizeVisualOutputTargetSource(raw)
  assert.equal(source, `第一段\n\n  第二段\n${long}`)
  assert.equal(source.endsWith('…'), false)
  assert.equal(normalizeVisualOutputTargetSource(null), '')
  assert.equal(normalizeVisualOutputTargetSource(42), '')
  assert.equal(normalizeVisualOutputTargetSource('\u0000 \r\n \u0000'), '')
  assert.equal(
    normalizeVisualOutputTargetExcerpt(raw).text,
    `${[...source].slice(0, VISUAL_OUTPUT_TARGET_EXCERPT_MAX).join('')}…`,
    'excerpt reuses the unfiltered source and only then bounds by code point',
  )
})

test('visual output excerpts preserve safe paragraph breaks, strip NUL and bound by code point', () => {
  assert.deepEqual(normalizeVisualOutputTargetExcerpt('  第一行\r\n\r\n\r\n  第二行 \u0000 \n'), {
    text: '第一行\n\n  第二行',
    truncated: false,
  })
  assert.deepEqual(normalizeVisualOutputTargetExcerpt('字'.repeat(VISUAL_OUTPUT_TARGET_EXCERPT_MAX)), {
    text: '字'.repeat(VISUAL_OUTPUT_TARGET_EXCERPT_MAX),
    truncated: false,
  })
  const emoji = normalizeVisualOutputTargetExcerpt('😀'.repeat(VISUAL_OUTPUT_TARGET_EXCERPT_MAX + 4))
  assert.equal(emoji.truncated, true)
  assert.equal([...emoji.text].length, VISUAL_OUTPUT_TARGET_EXCERPT_MAX + 1)
  assert.equal(emoji.text, `${'😀'.repeat(VISUAL_OUTPUT_TARGET_EXCERPT_MAX)}…`)
  assert.deepEqual(normalizeVisualOutputTargetExcerpt(null), { text: '', truncated: false })
})

test('input/textarea selection reader accepts only a valid forward range and trims it', () => {
  assert.equal(readVisualOutputTargetSelection('暖意随行，通勤更从容', 0, 2), '暖意')
  assert.equal(readVisualOutputTargetSelection('暖意随行，通勤更从容', 5, 10), '通勤更从容')
  assert.equal(readVisualOutputTargetSelection('暖意随行，通勤更从容', 2, 2), '')
  assert.equal(readVisualOutputTargetSelection('暖意随行，通勤更从容', 8, 2), '')
  assert.equal(readVisualOutputTargetSelection('暖意随行，通勤更从容', -1, 2), '')
  assert.equal(readVisualOutputTargetSelection('暖意随行，通勤更从容', 1, 99), '')
  assert.equal(readVisualOutputTargetSelection('暖意随行，通勤更从容', 1.5, 3), '')
  assert.equal(readVisualOutputTargetSelection('暖 意', 1, 2), '')
  assert.equal(readVisualOutputTargetSelection('暖意随行', Number.NaN, 3), '')
})

test('page labels recognize all four visual pages and text-only draft notes its boundary', () => {
  assert.equal(visualOutputPageLabel('product-images'), '产品细节图')
  assert.equal(visualOutputPageLabel('posters'), '模板海报')
  assert.equal(visualOutputPageLabel('poster-remake'), '海报复刻')
  assert.equal(visualOutputPageLabel('detail-page'), '电商详情页')
  assert.equal(isVisualOutputTargetPageId('posters'), true)
  assert.equal(isVisualOutputTargetPageId('unknown'), false)
  assert.equal(isVisualOutputTargetPageId('__proto__'), false)
  assert.equal(visualOutputPageLabel('unknown'), '视觉创作')

  const draft = buildVisualOutputTargetDraftText({
    pageId: 'posters',
    target: { fieldKey: 'topic', fieldLabel: ' 主标题 ', excerpt: ' 暖意随行 ', mode: 'selection' },
  })
  assert.equal(draft, [
    '〔指哪改｜模板海报 · 文字方案｜主标题｜选段〕',
    '说明：只修改这一项文字；不自动改写其他字段、不改左侧草稿，也不生成、上传图片。',
    '原文：暖意随行',
    '请只修改这里：',
  ].join('\n'))
  assert.ok(!/已生成图片|已上传|已发送|已保存|已改写/.test(draft))
})

test('whole multi-line field draft preserves paragraphs and bounds excerpt with readable fallback', () => {
  const long = '文'.repeat(VISUAL_OUTPUT_TARGET_EXCERPT_MAX + 8)
  const source = `第一段\r\n\r\n\r\n${long}`
  const draft = buildVisualOutputTargetDraftText({
    pageId: 'detail-page',
    target: {
      fieldKey: 'screen:1:copy',
      fieldLabel: '   ',
      excerpt: source,
      mode: 'whole',
    },
  })
  const normalized = normalizeVisualOutputTargetExcerpt(source)
  assert.ok(draft.startsWith('〔指哪改｜电商详情页 · 文字方案｜文字候选｜整项〕\n'))
  assert.ok(draft.includes('不生成、上传图片'))
  assert.equal(normalized.truncated, true)
  assert.ok(normalized.text.startsWith('第一段\n\n'))
  assert.ok(normalized.text.endsWith('…'))
  assert.equal([...normalized.text].length, VISUAL_OUTPUT_TARGET_EXCERPT_MAX + 1)
  assert.ok(draft.includes(`原文（节选）：${normalized.text}\n请只修改这里：`))
})

function baseTarget(overrides = {}) {
  return {
    fieldKey: 'topic',
    fieldLabel: '主标题',
    excerpt: '暖意随行',
    mode: 'selection',
    ...overrides,
  }
}

const defaultCandidate = {
  key: 'topic',
  label: '主标题（可编辑）',
  value: '暖意随行，通勤更从容',
  maxLength: 40,
  multiline: false,
}

function fixture(options = {}) {
  const calls = []
  const readKeys = []
  const fields = options.fields ?? [options.field ?? defaultCandidate]
  const unexpected = (name) => () => { calls.push([`unexpected-${name}`]) }
  const actions = options.noActions ? undefined : {
    bringToConversation(handoff) {
      calls.push(['bring', handoff])
      if (options.throwBring) throw new Error('offline')
      return options.bringResult ?? true
    },
    notify(message, tone) {
      calls.push(['notify', message, tone])
    },
    rewrite: unexpected('rewrite'),
    generate: unexpected('generate'),
    applyCandidates: unexpected('apply'),
    saveCurrentVersion: unexpected('save'),
    send: unexpected('send'),
  }
  return {
    calls,
    deps: {
      actions,
      context: { spaceId: 'space-synthetic', projectId: 'project-synthetic' },
      pageId: options.pageId ?? 'posters',
      running: options.running ?? false,
      stale: options.stale ?? false,
      rewritePending: options.rewritePending ?? false,
      ...(options.noGetField ? {} : {
        getField: options.getField ?? ((fieldKey) => {
          readKeys.push(fieldKey)
          return fields.find((field) => field?.key === fieldKey) ?? null
        }),
      }),
    },
    fields,
    readKeys,
  }
}

test('selected poster field carries only that field and rewrite intent without rewriting or generating images', async () => {
  const f = fixture()
  const before = JSON.stringify(f.fields)
  const outcome = await handoffVisualOutputTarget(f.deps, baseTarget({ fieldLabel: ' 主标题 ', excerpt: ' 暖意随行 ' }))
  assert.deepEqual(outcome, {
    ok: true,
    message: '已把修改位置和原文节选带到原生对话，尚未发送；请补充修改要求后自行发送。',
  })
  assert.deepEqual(f.calls.map(([kind]) => kind), ['bring', 'notify'])
  const handoff = f.calls[0][1]
  assert.equal(handoff.kind, 'no996-studio-handoff')
  assert.equal(handoff.pageId, 'posters')
  assert.equal(handoff.methodId, 'visual-output-targeted-selection')
  assert.equal(handoff.mode, 'rewrite')
  assert.equal(handoff.title, '模板海报 · 主标题')
  assert.equal(handoff.spaceId, 'space-synthetic')
  assert.equal(handoff.projectId, 'project-synthetic')
  assert.deepEqual(handoff.selectedItemIds, ['visual-output-topic'])
  assert.equal(handoff.targetItemId, 'visual-output-topic')
  assert.deepEqual(handoff.items, [{ id: 'visual-output-topic', text: '主标题：暖意随行' }])
  assert.equal(handoff.draftText, [
    '〔指哪改｜模板海报 · 文字方案｜主标题｜选段〕',
    '说明：只修改这一项文字；不自动改写其他字段、不改左侧草稿，也不生成、上传图片。',
    '原文：暖意随行',
    '请只修改这里：',
  ].join('\n'))
  assert.equal(handoff.form.topic, handoff.draftText)
  assert.equal(f.calls[1][2], 'success')
  assert.equal(f.calls.some(([kind]) => kind.startsWith('unexpected-')), false)
  assert.deepEqual(f.readKeys, ['topic'], 'latest execution field is read once at handoff time')
  assert.equal(JSON.stringify(f.fields), before, 'handoff never mutates candidates or drafts')
})

test('whole detail-page field keeps stable sanitized item id and bounds padded copy', async () => {
  const f = fixture({
    pageId: 'detail-page',
    field: {
      key: 'screen:1:copy',
      label: '第 2 屏文案（可编辑）',
      value: '第一段\r\n\r\n\r\n第二段  ',
      maxLength: 400,
      multiline: true,
    },
  })
  const outcome = await handoffVisualOutputTarget(f.deps, baseTarget({
    fieldKey: 'screen:1:copy',
    fieldLabel: '第 2 屏文案',
    excerpt: '第一段\r\n\r\n\r\n第二段',
    mode: 'whole',
  }))
  assert.equal(outcome.ok, true)
  const handoff = f.calls[0][1]
  assert.equal(handoff.pageId, 'detail-page')
  assert.equal(handoff.title, '电商详情页 · 第 2 屏文案')
  assert.equal(handoff.mode, 'rewrite')
  assert.deepEqual(handoff.selectedItemIds, ['visual-output-screen-1-copy'])
  assert.equal(handoff.targetItemId, 'visual-output-screen-1-copy')
  assert.deepEqual(handoff.items, [{
    id: 'visual-output-screen-1-copy',
    text: '第 2 屏文案：第一段\n\n第二段',
  }])
  assert.ok(handoff.draftText.startsWith('〔指哪改｜电商详情页 · 文字方案｜第 2 屏文案｜整项〕\n'))
  assert.ok(handoff.draftText.includes('\n原文：第一段\n\n第二段\n请只修改这里：'))
  assert.equal(f.calls.some(([kind]) => kind.startsWith('unexpected-')), false)
  assert.deepEqual(f.readKeys, ['screen:1:copy'])
})

test('running, stale, rewrite-pending, missing host and malformed targets refuse without host calls', async () => {
  const cases = [
    [fixture({ running: true }), baseTarget()],
    [fixture({ stale: true }), baseTarget()],
    [fixture({ rewritePending: true }), baseTarget()],
    [fixture({ noActions: true }), baseTarget()],
    [fixture({ pageId: 'unknown' }), baseTarget()],
    [fixture(), baseTarget({ fieldKey: '' })],
    [fixture(), baseTarget({ fieldKey: 'bad key' })],
    [fixture(), baseTarget({ fieldKey: 'x'.repeat(121) })],
    [fixture(), baseTarget({ fieldLabel: ' \n ' })],
    [fixture(), baseTarget({ mode: 'generate' })],
    [fixture(), baseTarget({ excerpt: ' \n ' })],
    [fixture(), baseTarget({ excerpt: null })],
    [fixture(), baseTarget({ excerpt: '\u0000 \u0000' })],
    [fixture(), null],
    [fixture({ noGetField: true }), baseTarget()],
  ]
  for (const [f, target] of cases) {
    const outcome = await handoffVisualOutputTarget(f.deps, target)
    assert.equal(outcome.ok, false)
    assert.ok(outcome.message.length > 0)
    assert.equal(f.calls.length, 0, 'refused input must not call host or unintended actions')
  }
})

test('latest field identity, non-empty body and current label are rechecked before handoff', async () => {
  const metadata = {
    actions: undefined,
    context: { spaceId: 'space-synthetic', projectId: 'project-synthetic' },
    pageId: 'posters',
    running: false,
    stale: false,
    rewritePending: false,
  }
  const field = (overrides = {}) => ({ ...defaultCandidate, ...overrides })
  const read = (fields) => (key) => fields.find((entry) => entry.key === key) ?? null
  const cases = [
    // Missing, unreadable or changed candidates.
    [{ ...metadata, getField: read([]) }, baseTarget()],
    [{ ...metadata, getField: () => undefined }, baseTarget()],
    [{ ...metadata, getField: () => null }, baseTarget()],
    [{ ...metadata, getField: () => { throw new Error('unavailable') } }, baseTarget()],
    [{ ...metadata, getField: read([field({ key: 'badge' })]) }, baseTarget()],
    [{ ...metadata, getField: read([field({ value: '   \u0000  ' })]) }, baseTarget()],
    [{ ...metadata, getField: read([field({ label: '' })]) }, baseTarget()],
    [{ ...metadata, getField: read([field({ label: '（可编辑）' })]) }, baseTarget()],
    // Old labels: renamed current field, stale target label and unsupported parenthetical suffix.
    [{ ...metadata, getField: read([field({ label: '副标题（可编辑）' })]) }, baseTarget()],
    [{ ...metadata, getField: read([field({ label: '主标题（可编辑）' })]) }, baseTarget({ fieldLabel: '主标题（旧）' })],
    // Old selection: reordered text means the old excerpt no longer belongs to the latest body.
    [{ ...metadata, getField: read([field({ value: '通勤更从容，暖意随行' })]) }, baseTarget({ excerpt: '暖意随行，通勤更从容' })],
    // Whole-item mismatch after latest body change.
    [{ ...metadata, getField: read([field({ value: '暖意随行，通勤更从容！' })]) }, baseTarget({ excerpt: '暖意随行，通勤更从容', mode: 'whole' })],
    // Selection crossing a removed paragraph.
    [{
      ...metadata,
      getField: read([field({ key: 'aiPlan', label: '文字方案（可编辑）', value: '第一段\n\n第二段' })]),
    }, baseTarget({ fieldKey: 'aiPlan', fieldLabel: '文字方案', excerpt: '第二段\n\n第三段', mode: 'selection' })],
  ]
  for (const [rawDeps, target] of cases) {
    const f = fixture()
    const outcome = await handoffVisualOutputTarget({ ...rawDeps, actions: f.deps.actions }, target)
    assert.equal(outcome.ok, false, `should refuse ${target.excerpt}`)
    assert.ok(outcome.message.length > 0)
    assert.equal(f.calls.length, 0, 'refused latest-state check must not call host actions')
  }
})

test('latest matching text and accepted current label still hand off with canonical label and bounded excerpt', async () => {
  const f = fixture({
    field: {
      ...defaultCandidate,
      label: '主标题（可编辑）',
      value: '暖意随行\r\n\r\n\r\n通勤更从容  ',
    },
  })
  const outcome = await handoffVisualOutputTarget(f.deps, baseTarget({
    fieldLabel: '主标题（可编辑）',
    excerpt: '通勤更从容',
  }))
  assert.equal(outcome.ok, true)
  const handoff = f.calls[0][1]
  assert.equal(handoff.title, '模板海报 · 主标题', 'raw candidate label is normalized for display')
  assert.deepEqual(handoff.items, [{ id: 'visual-output-topic', text: '主标题：通勤更从容' }])
  assert.equal(handoff.draftText.includes('\n原文：通勤更从容\n'), true)

  const normalized = fixture({
    field: { ...defaultCandidate, value: '  暖意随行  \r\n\r\n  ' },
  })
  const whole = await handoffVisualOutputTarget(normalized.deps, baseTarget({
    excerpt: '暖意随行',
    mode: 'whole',
  }))
  assert.equal(whole.ok, true, 'whole mode compares normalized latest body')
})

test('host rejection or thrown handoff reports failure without rewriting, saving or sending', async () => {
  for (const options of [{ bringResult: false }, { throwBring: true }]) {
    const f = fixture(options)
    const outcome = await handoffVisualOutputTarget(f.deps, baseTarget())
    assert.equal(outcome.ok, false)
    assert.match(outcome.message, /保持不变/)
    assert.deepEqual(f.calls.map(([kind]) => kind), ['bring', 'notify'])
    assert.equal(f.calls[1][2], 'info')
    assert.ok(!/已带到|已发送|已保存|已改写|已生成/.test(f.calls[1][1]))
    assert.equal(f.calls.some(([kind]) => kind.startsWith('unexpected-')), false)
  }
})

const singleField = {
  key: 'topic',
  label: '主标题',
  value: '暖意随行，通勤更从容',
  maxLength: 40,
  multiline: false,
  hint: '建议短而清晰',
}
const multiField = {
  key: 'aiPlan',
  label: '文字方案',
  value: '第一行\n第二行',
  maxLength: 4000,
  multiline: true,
  hint: '仅文字，不是图片',
}
const noop = () => {}

function renderField(field = singleField, props = {}) {
  return renderToStaticMarkup(React.createElement(fieldModule.TargetedCandidateField, {
    field,
    inputId: 'target-field-id',
    rewriteRunning: false,
    rewriteTargetKey: '',
    stale: false,
    targetDisabled: false,
    onCandidateChange: noop,
    onRewrite: noop,
    ...props,
  }))
}

function targetButton(html, key = 'topic') {
  return html.match(new RegExp(`<button[^>]*data-visual-target-pick="${key}"[^>]*>`))?.[0] ?? ''
}

test('SSR: candidate field preserves input/textarea, hint and official rewrite with targeting hidden by default', () => {
  const plain = renderField()
  assert.ok(plain.includes('data-visual-candidate="topic"'))
  assert.ok(plain.includes('data-visual-candidate-input="topic"'))
  assert.ok(plain.includes('id="target-field-id"'))
  assert.ok(plain.includes('主标题'))
  assert.ok(plain.includes('建议短而清晰'))
  assert.match(plain, /<button[^>]*data-visual-rewrite-target="topic"[^>]*aria-label="改写此项：主标题"[^>]*>/)
  assert.ok(plain.includes('改写此项'))
  assert.equal(plain.includes('data-visual-target-pick='), false)
  assert.equal(plain.includes('data-visual-target-note='), false)

  const multi = renderField(multiField)
  assert.ok(multi.includes('<textarea'))
  assert.ok(multi.includes('rows="3"'))
  assert.ok(multi.includes('data-visual-candidate-input="aiPlan"'))
  assert.ok(multi.includes('第一行\n第二行'))
  assert.ok(multi.includes('仅文字，不是图片'))
  assert.equal(multi.includes('data-visual-target-pick='), false)
})

test('SSR: target action appears with callback and disables for busy, stale, empty or rewritten fields', () => {
  const never = async () => ({ ok: true, message: 'never' })
  const active = renderField(singleField, { onTarget: never })
  const button = targetButton(active)
  assert.ok(button.includes('aria-label="指哪改：主标题"'))
  assert.ok(button.includes('data-visual-target-pick="topic"'))
  assert.equal(button.includes('disabled=""'), false)
  assert.ok(active.includes('指哪改'))
  assert.ok(active.includes('改写此项'))
  assert.equal(active.includes('data-visual-target-note='), false)

  const screenCopy = renderField({
    key: 'screen:1:copy',
    label: '第 2 屏文案',
    value: '分屏文案',
    maxLength: 400,
    multiline: true,
  }, { onTarget: never })
  assert.ok(screenCopy.includes('<textarea'))
  assert.ok(screenCopy.includes('rows="3"'))
  assert.ok(targetButton(screenCopy, 'screen:1:copy').includes('aria-label="指哪改：第 2 屏文案"'))
  assert.ok(screenCopy.includes('data-visual-target-pick="screen:1:copy"'))

  const busy = renderField(singleField, { targetDisabled: true, onTarget: never })
  assert.ok(targetButton(busy).includes('disabled=""'))
  const stale = renderField(singleField, { stale: true, onTarget: never })
  assert.ok(targetButton(stale).includes('disabled=""'))
  const staleRewrite = stale.match(/<button\b[^>]*data-visual-rewrite-target="topic"[^>]*>/)?.[0] ?? ''
  assert.ok(staleRewrite.includes('disabled=""'))
  const empty = renderField({ ...singleField, value: '  \n ' }, { onTarget: never })
  assert.ok(targetButton(empty).includes('disabled=""'))
  const rewriting = renderField(singleField, {
    targetDisabled: true,
    rewriteRunning: true,
    rewriteTargetKey: 'topic',
    onTarget: never,
  })
  assert.ok(targetButton(rewriting).includes('disabled=""'))
  assert.ok(rewriting.includes('正在改写…'))
})

test('SSR: page-level targetBusy only disables targeting, keeping input/rewrite notes available', () => {
  const never = async () => ({ ok: true, message: 'never' })
  const busyField = renderField(singleField, { onTarget: never, targetBusy: true })
  assert.ok(targetButton(busyField).includes('disabled=""'), 'busy page disables the target action')
  const rewriteButton = busyField.match(/<button\b[^>]*data-visual-rewrite-target="topic"[^>]*>/)?.[0] ?? ''
  assert.ok(rewriteButton.length > 0)
  assert.equal(rewriteButton.includes('disabled=""'), false, 'rewrite stays available during another handoff')
  const inputTag = busyField.match(/<input\b[^>]*data-visual-candidate-input="topic"[^>]*>/)?.[0] ?? ''
  assert.ok(inputTag.length > 0)
  assert.equal(inputTag.includes('disabled=""'), false, 'editing stays available during another handoff')
  assert.ok(busyField.includes('建议短而清晰'))
  assert.ok(busyField.includes('改写此项'))
  assert.ok(busyField.includes('>指哪改<'))
  assert.equal(busyField.includes('正在带入…'), false, 'other fields do not claim to be the active request')

  const busyPane = renderPane({ onTarget: never, targetBusy: true })
  const targetTags = [...busyPane.matchAll(/<button\b[^>]*>/g)].map((match) => match[0])
    .filter((tag) => tag.includes('data-visual-target-pick='))
  assert.equal(targetTags.length, 3)
  assert.equal(targetTags.every((tag) => tag.includes('disabled=""')), true)
  const rewriteTags = [...busyPane.matchAll(/<button\b[^>]*>/g)].map((match) => match[0])
    .filter((tag) => tag.includes('data-visual-rewrite-target='))
  assert.equal(rewriteTags.length, 3)
  assert.equal(rewriteTags.every((tag) => tag.includes('disabled=""')), false)
  const inputTags = busyPane.match(/<(?:input|textarea)\b[^>]*data-visual-candidate-input="[^"]+"[^>]*>/g) ?? []
  assert.equal(inputTags.length, 3)
  assert.equal(inputTags.every((tag) => tag.includes('disabled=""')), false)
  assert.ok(busyPane.includes('复制文字'))
  assert.ok(busyPane.includes('采用到创作'))
  assert.ok(busyPane.includes('保存草稿'))
  assert.ok(busyPane.includes('改写此项'))
})

function renderPane(props = {}) {
  return renderToStaticMarkup(React.createElement(paneModule.OutputPane, {
    pageId: 'posters',
    result: {
      phase: 'done',
      message: '已完成',
      receiptId: 'receipt-1',
      sessionId: 'session-1',
      candidates: [
        singleField,
        { key: 'badge', label: '角标文案', value: '限时上新', maxLength: 12, multiline: false },
        multiField,
      ],
      adopted: false,
      lastMode: 'generate',
    },
    rewrite: { phase: 'idle', targetKey: '', targetLabel: '', message: '', receiptId: '', sessionId: '' },
    summaryPills: ['主标题', '仅文字'],
    onCopy: noop,
    onSaveDraft: noop,
    onAdopt: noop,
    onCandidateChange: noop,
    onRewrite: noop,
    onCancel: noop,
    ...props,
  }))
}

test('SSR: OutputPane keeps candidates/copy/adopt and exposes targeting only when wired and idle', () => {
  const plain = renderPane()
  assert.equal((plain.match(/data-visual-candidate-input="/g) ?? []).length, 3)
  assert.equal((plain.match(/data-visual-rewrite-target="/g) ?? []).length, 3)
  assert.equal(plain.includes('data-visual-target-pick='), false)
  assert.ok(plain.includes('复制文字'))
  assert.ok(plain.includes('采用到创作'))
  assert.ok(plain.includes('仅文字方案'))
  assert.ok(plain.includes('不生成或上传图片'))

  const never = async () => ({ ok: true, message: 'never' })
  const wired = renderPane({ onTarget: never })
  assert.equal((wired.match(/data-visual-target-pick="/g) ?? []).length, 3)
  assert.equal((wired.match(/data-visual-rewrite-target="/g) ?? []).length, 3)
  assert.ok(wired.includes('data-visual-target-pick="topic"'))
  assert.ok(wired.includes('data-visual-target-pick="badge"'))
  assert.ok(wired.includes('data-visual-target-pick="aiPlan"'))
  assert.equal(wired.includes('data-visual-target-note='), false)
  assert.ok(wired.includes('复制文字'))
  assert.ok(wired.includes('采用到创作'))

  const stale = renderPane({ stale: true, onTarget: never })
  assert.equal((stale.match(/data-visual-target-pick="/g) ?? []).length, 3)
  const staleButtons = [...stale.matchAll(/<button\b[^>]*>/g)].map((match) => match[0])
  assert.equal(staleButtons.filter((tag) => tag.includes('data-visual-target-pick=') && tag.includes('disabled=""')).length, 3)
  assert.equal(staleButtons.filter((tag) => tag.includes('data-visual-rewrite-target=') && tag.includes('disabled=""')).length, 3)
  assert.ok(stale.includes('旧候选仅供复制'))
})

test('visual studio entry wires all four OutputPane text routes to the handoff helper', () => {
  const source = readFileSync(resolve(repoRoot, 'plugins/workbench-brand/src/client/studios/restored/visual-studios.tsx'), 'utf8')
  const hookSource = readFileSync(resolve(repoRoot, 'plugins/workbench-brand/src/client/studios/restored/visual/hooks/use-visual-workbench.ts'), 'utf8')
  const handoffSource = readFileSync(resolve(repoRoot, 'plugins/workbench-brand/src/client/studios/restored/visual/output-target-handoff.ts'), 'utf8')
  const paneSource = readFileSync(resolve(repoRoot, 'plugins/workbench-brand/src/client/studios/restored/visual/OutputPane.tsx'), 'utf8')
  const fieldSource = readFileSync(resolve(repoRoot, 'plugins/workbench-brand/src/client/studios/restored/visual/TargetedCandidateField.tsx'), 'utf8')
  assert.equal(source.includes('outputTargetHandler('), false, 'entry no longer builds an uncoupled handler per render')
  assert.equal((source.match(/onTarget=\{wb\.targetHandler\}/g) ?? []).length, 4, 'all four OutputPane routes use the hook handler')
  assert.equal((source.match(/targetBusy=\{wb\.targetHandoffBusy\}/g) ?? []).length, 8, 'four left panes and four output panes receive target busy')
  for (const pageId of ['product-images', 'posters', 'poster-remake', 'detail-page']) {
    assert.ok(source.includes(`<OutputPane\n            pageId="${pageId}"`), `missing OutputPane for ${pageId}`)
  }
  for (const token of [
    'handoffBusyRef',
    'mountedRef',
    'latestRef',
    'targetHandoffBusy',
    'targetHandler',
    'handoffVisualOutputTarget',
    'getField',
    "rewrite.phase === 'pending'",
    'if (mountedRef.current) setTargetHandoffBusy(false)',
  ]) {
    assert.ok(hookSource.includes(token), `visual workbench hook missing ${token}`)
  }
  assert.equal((hookSource.match(/handoffBusyRef\.current = true/g) ?? []).length, 2, 'whole-draft and targeted handoffs share one ref lock')
  assert.equal((hookSource.match(/handoffBusyRef\.current = false/g) ?? []).length, 2, 'both handoff paths release the shared ref lock')
  assert.ok(handoffSource.includes('candidateDisplayLabel'))
  assert.ok(handoffSource.includes('normalizeVisualOutputTargetSource'))
  assert.equal(paneSource.includes('useState'), false, 'OutputPane stays controlled')
  assert.ok(paneSource.includes('targetBusy={targetBusy}'))
  assert.ok(fieldSource.includes('targetBusy'))
  assert.equal(/data-visual-rewrite-target=\{field\.key\}[\s\S]{0,80}targeting/.test(fieldSource), false)
})

test('SSR: VisualLeftPane whole-draft handoff yields to the shared target busy state without extra state', async () => {
  const { VisualLeftPane } = leftPaneModule
  const base = {
    persistError: '',
    notice: '提示仍然可见',
    handoffState: 'idle',
    running: false,
    studioReady: true,
    executionReason: undefined,
    handoffAvailable: true,
    onGenerate: noop,
    onCancel: noop,
    onHandoff: noop,
    children: React.createElement('p', { 'data-field': 'product' }, '字段内容'),
  }
  const idle = renderToStaticMarkup(React.createElement(VisualLeftPane, base))
  assert.ok(idle.includes('仅带到 AI 对话'))
  assert.ok(idle.includes('字段内容'))
  const busy = renderToStaticMarkup(React.createElement(VisualLeftPane, { ...base, targetBusy: true }))
  const buttons = [...busy.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g)].map((match) => match[0])
  const handoffButton = buttons.find((button) => button.includes('正在带入…'))
  assert.ok(handoffButton, 'whole-draft button shows restrained busy wording')
  assert.ok(handoffButton.includes('disabled=""'), 'whole-draft button is disabled during targeted handoff')
  assert.ok(busy.includes('生成文字方案'))
  assert.ok(busy.includes('提示仍然可见'))
  assert.equal(busy.includes('>仅带到 AI 对话<'), false)
})
