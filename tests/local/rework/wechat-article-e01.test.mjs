/**
 * E01 WeChat article page-local contracts (pure/Node only).
 *
 * Covers stable block identities for old/new drafts, the rendered standalone
 * HTML export and its Blob download helper. No browser, host or model calls.
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  listImages,
  splitBlocks,
} from '../../../plugins/workbench-brand/src/client/studios/restored/wechat/article.ts'
import {
  createClearedWechatState,
  createInitialWechatState,
  normalizeWechatBlockIds,
  normalizeWechatState,
  reconcileWechatBlockIds,
  withWechatContent,
  withWechatTitle,
} from '../../../plugins/workbench-brand/src/client/studios/restored/wechat/model.ts'
import {
  buildWechatStandaloneHtml,
  downloadWechatHtml,
  wechatHtmlFileName,
  WECHAT_EXPORT_REVOKE_DELAY_MS,
} from '../../../plugins/workbench-brand/src/client/studios/restored/wechat/export.ts'

const BLOCK_ID = /^b-[A-Za-z0-9]+-[A-Za-z0-9]+$/

test('old drafts without block IDs normalize to deterministic, unique stable IDs', () => {
  const content = ['# 小标题', '第一段正文', '![](data:image/png;base64,AAA)', '第一段正文'].join('\n\n')
  const first = normalizeWechatState({ title: '旧稿', content })
  const second = normalizeWechatState({ title: '旧稿', content })
  assert.equal(first.blockIds.length, splitBlocks(content).length)
  assert.deepEqual(first.blockIds, second.blockIds, 'normalization of an old draft is deterministic')
  assert.ok(first.blockIds.every((id) => BLOCK_ID.test(id)))
  assert.equal(new Set(first.blockIds).size, 4, 'duplicate paragraphs still get distinct identities')
  assert.equal(first.content, content, 'normalization never rewrites article text')

  const explicit = normalizeWechatState({ content: '甲\n\n乙', blockIds: ['b-keep-0', 'b-keep-1'] })
  assert.deepEqual(explicit.blockIds, ['b-keep-0', 'b-keep-1'])
  const invalid = normalizeWechatState({ content: '甲\n\n乙', blockIds: ['1', 'b-keep-0'] })
  assert.ok(BLOCK_ID.test(invalid.blockIds[0]), 'index-like values are not reused as stable IDs')
  assert.equal(invalid.blockIds[1], 'b-keep-0')
  const duplicate = normalizeWechatBlockIds(['b-same-0', 'b-same-0'], ['甲', '乙'])
  assert.equal(new Set(duplicate).size, 2, 'duplicate persisted IDs are repaired')
  assert.equal(duplicate[0], 'b-same-0')
})

test('reconciliation keeps IDs with moved blocks and edited blocks, never reuses a removed ID', () => {
  const ids = ['b-a-0', 'b-b-0', 'b-c-0']
  const previous = ['A', 'B', 'C'].join('\n\n')

  assert.deepEqual(
    reconcileWechatBlockIds(ids, previous, ['C', 'A', 'B'].join('\n\n')),
    ['b-c-0', 'b-a-0', 'b-b-0'],
  )
  assert.deepEqual(
    reconcileWechatBlockIds(ids, previous, ['A', 'B 改写', 'C'].join('\n\n')),
    ids,
    'editing one paragraph keeps its identity',
  )
  assert.deepEqual(
    reconcileWechatBlockIds(ids, previous, ['A', 'C'].join('\n\n')),
    ['b-a-0', 'b-c-0'],
  )

  const inserted = reconcileWechatBlockIds(ids, previous, ['X', 'A', 'B', 'C'].join('\n\n'))
  assert.notEqual(inserted[0], ids[0])
  assert.ok(!ids.includes(inserted[0]))
  assert.deepEqual(inserted.slice(1), ids)

  const replaced = reconcileWechatBlockIds(ids, previous, ['A', 'C', 'D'].join('\n\n'))
  assert.equal(replaced.includes('b-b-0'), false, 'removed block ID is not recycled for a new block')
  assert.equal(replaced[2] !== 'b-b-0', true)
})

test('content edits through withWechatContent preserve text, ordering and aligned block IDs', () => {
  const content = [
    '第一段 **加粗** 与 [链接](https://example.com)',
    '- 列表一\n- 列表二',
    '> 引用一句',
    '![配图](data:image/png;base64,AAA)',
  ].join('\n\n')
  const state = normalizeWechatState({ title: '标题', content })
  const original = JSON.parse(JSON.stringify(state))

  const appended = withWechatContent(state, `${content}\n\n结尾新段`)
  assert.equal(appended.content, `${content}\n\n结尾新段`, 'article text is kept byte-for-byte')
  assert.equal(appended.blockIds.length, 5)
  assert.deepEqual(appended.blockIds.slice(0, 4), state.blockIds)
  assert.equal(state.content, content, 'the previous state is not mutated')
  assert.deepEqual(state, original)

  // Switching theme/template through normalization must not touch the prose or IDs.
  const themed = normalizeWechatState({ ...appended, themeKey: 'dark', articleTemplate: 'warm' })
  assert.equal(themed.content, appended.content)
  assert.equal(themed.title, appended.title)
  assert.deepEqual(themed.blockIds, appended.blockIds)

  const retitled = withWechatTitle(appended, '新'.repeat(80))
  assert.equal(retitled.title.length, 64)
  assert.equal(retitled.content, appended.content)
  assert.deepEqual(retitled.blockIds, appended.blockIds)

  const images = listImages(content, state.blockIds)
  assert.equal(images.length, 1)
  assert.equal(images[0].id, state.blockIds[3])
  assert.deepEqual(listImages(content), [{ blockIndex: 3, alt: '配图', url: 'data:image/png;base64,AAA' }])
})

test('clearing creates an empty draft without prefilled prose and keeps only context defaults', () => {
  const context = {
    products: [{ id: 'p1', label: '春茶礼盒' }],
    personas: [{ id: 'a1', label: '茶店老板' }],
    prefill: {
      topic: '预填选题',
      goal: '获客',
      productRefId: 'p1',
      personaRefId: 'a1',
      params: { themeKey: 'red', articleTemplate: 'editorial' },
    },
  }
  const seeded = createInitialWechatState(context)
  assert.equal(seeded.topic, '预填选题')
  const cleared = createClearedWechatState(context)
  assert.equal(cleared.topic, '')
  assert.equal(cleared.goal, '')
  assert.equal(cleared.title, '')
  assert.equal(cleared.content, '')
  assert.deepEqual(cleared.blockIds, [])
  assert.equal(cleared.materialText, '')
  assert.equal(cleared.referenceText, '')
  assert.deepEqual(cleared.angleCandidates, [])
  assert.deepEqual(cleared.outlineBlocks, [])
  assert.equal(cleared.productRefId, 'p1', 'chosen/default references may stay')
  assert.equal(cleared.themeKey, 'red')
  assert.equal(cleared.articleTemplate, 'editorial')
})

test('standalone HTML export is a clean document with only the rendered article', () => {
  const title = '标题 <测试> & "引号"'
  const content = [
    '导语第一段。',
    '## 小节标题',
    '**加粗** 与 <script>alert(1)</script> 以及 <img src=x onerror=alert(1)>',
    '> 引用一句',
    '- 列表一',
    '---',
    '![配图](data:image/png;base64,AAA)',
  ].join('\n\n')
  const html = buildWechatStandaloneHtml(title, content)

  assert.ok(html.startsWith('<!doctype html>'))
  assert.ok(html.includes('<html lang="zh-CN">'))
  assert.ok(html.includes('<meta charset="utf-8">'))
  assert.ok(html.includes('<title>标题 &lt;测试&gt; &amp; &quot;引号&quot;</title>'))
  assert.ok(html.includes('<h1 style="'))
  assert.ok(html.includes('标题 &lt;测试&gt; &amp; &quot;引号&quot;</h1>'))
  assert.ok(html.includes('导语第一段。'))
  assert.ok(html.includes('<strong>加粗</strong>'))
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'))
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'))
  assert.ok(html.includes('<img src="data:image/png;base64,AAA" alt="配图"'))
  assert.ok(html.includes('border-top:1px solid #dfe8e9'))

  // No editor controls, selection outlines, scripts, external refs or class names.
  for (const forbidden of [
    '<script',
    'class=',
    'data-studio',
    'contenteditable',
    'outline:',
    '复制 Markdown',
    '下载 HTML',
    '清空草稿',
    '指哪改',
    '应用候选',
    'PROOF',
    'https://',
  ]) {
    assert.equal(html.includes(forbidden), false, `export must not contain ${forbidden}`)
  }
  assert.equal(/<[^>]*\son(?:click|error|load)\s*=/i.test(html), false, 'no executable event-handler attributes')
  assert.equal(html.includes('<img src=x onerror'), false, 'injected raw HTML stays escaped text')

  const empty = buildWechatStandaloneHtml('', '')
  assert.equal(empty.includes('<h1'), false, 'no fabricated heading when the title is empty')
  assert.ok(empty.includes('<title>公众号文章</title>'))
})

test('HTML filename is title-derived, safe and falls back honestly', () => {
  assert.equal(wechatHtmlFileName('  '), '公众号文章.html')
  assert.equal(wechatHtmlFileName('a/b:c*?"<>|'), 'a b c.html')
  assert.equal(wechatHtmlFileName('  春茶\n\t指南  '), '春茶 指南.html')
  const long = wechatHtmlFileName('标'.repeat(80))
  assert.equal(long.endsWith('.html'), true)
  assert.ok(long.length <= 65)
})

test('Blob HTML download helper uses an html Blob, clicks a named anchor and revokes the URL', () => {
  const calls = []
  const anchor = {
    href: '',
    download: '',
    click() { calls.push(['click', anchor.href, anchor.download]) },
    remove() { calls.push(['remove']) },
  }
  const blob = { parts: [], type: '' }
  const env = {
    createBlob(parts, type) {
      calls.push(['blob', parts, type])
      blob.parts = [...parts]
      blob.type = type
      return blob
    },
    createObjectURL(value) {
      calls.push(['createURL', value])
      return 'blob:wechat-html'
    },
    revokeObjectURL(url) {
      calls.push(['revoke', url])
    },
    createAnchor() { return anchor },
    attachAnchor(value) { calls.push(['attach', value]) },
    schedule(task, delay) {
      calls.push(['schedule', delay])
      task()
    },
  }
  const html = '<!doctype html><html><body><p>正文</p></body></html>'
  assert.equal(downloadWechatHtml('春茶指南.html', html, env), true)
  assert.deepEqual(calls, [
    ['blob', [html], 'text/html;charset=utf-8'],
    ['createURL', blob],
    ['attach', anchor],
    ['click', 'blob:wechat-html', '春茶指南.html'],
    ['remove'],
    ['schedule', WECHAT_EXPORT_REVOKE_DELAY_MS],
    ['revoke', 'blob:wechat-html'],
  ])

  const failing = {
    ...env,
    createBlob() { throw new Error('denied') },
  }
  assert.equal(downloadWechatHtml('春茶指南.html', html, failing), false)
})
