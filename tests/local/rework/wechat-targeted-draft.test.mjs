import assert from 'node:assert/strict'
import test from 'node:test'
import { buildWechatTargetDraftText } from '../../../plugins/workbench-brand/src/client/studios/restored/wechat/model.ts'

test('公众号指哪改只带位置、短摘录和待补要求，不伪造截图或授权', () => {
  const text = buildWechatTargetDraftText(
    { id: 'content:3', label: '正文第 4 段', text: '  第一行\n第二行' + '字'.repeat(180) },
    '第一杯春茶',
  )
  assert.match(text, /^〔指哪改｜公众号 · 第一杯春茶｜正文第 4 段〕\n位置内容：第一行 第二行/)
  assert.match(text, /请只修改这里：$/)
  assert.ok(text.length < 260)
  assert.ok(!/已上传|附图|截图已收到/.test(text))
})

test('标题或位置缺失仍有可读文案，不把空值当成作品名', () => {
  const text = buildWechatTargetDraftText({ id: 'title', label: '  ', text: '' }, '  ')
  assert.equal(text, '〔指哪改｜公众号 · 未命名作品｜所选位置〕\n请只修改这里：')
})
