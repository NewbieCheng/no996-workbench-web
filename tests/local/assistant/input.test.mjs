import assert from 'node:assert/strict'
import test from 'node:test'
import { readBootstrapFragment } from '../../../src/services/local-workbench/fragment.ts'
import {
  countCodePoints,
  createRequestId,
  shouldSubmitOnEnter,
  validateInputText,
} from '../../../src/services/local-workbench/input.ts'

test('fragment 只读取 bootstrap/code 并只清理授权片段，保留深链片段', () => {
  assert.deepEqual(readBootstrapFragment('#bootstrap=abc123'), { code: 'abc123', cleanedHash: '' })
  assert.deepEqual(readBootstrapFragment('#bootstrap=abc&deep=1'), { code: 'abc', cleanedHash: '#deep=1' })
  assert.deepEqual(readBootstrapFragment('#code=xyz&x=a'), { code: 'xyz', cleanedHash: '#x=a' })
  assert.deepEqual(readBootstrapFragment('#bootstrap=a%2Bb'), { code: 'a+b', cleanedHash: '' })
  assert.deepEqual(readBootstrapFragment('#/workbench/control?tab=team'), {
    code: null,
    cleanedHash: '#/workbench/control?tab=team',
  })
  assert.deepEqual(readBootstrapFragment(''), { code: null, cleanedHash: '' })
  // 空授权码也要被识别并清理（随后由客户端拒绝，不留在地址栏）。
  assert.deepEqual(readBootstrapFragment('#bootstrap='), { code: '', cleanedHash: '' })
  assert.deepEqual(readBootstrapFragment('#bootstrap=&deep=2'), { code: '', cleanedHash: '#deep=2' })
})

test('输入校验：空白拒绝、按 Unicode 码点计超限、不截断原始换行', () => {
  assert.equal(validateInputText('').ok, false)
  assert.equal(validateInputText('   \n\t ').ok, false)
  assert.equal(validateInputText('第一行\n\n第二行').ok, true)

  const exact = '𠀀'.repeat(12000) // 代理对，UTF-16 长度 24000
  assert.equal(exact.length, 24000)
  assert.equal(countCodePoints(exact), 12000)
  assert.equal(validateInputText(exact).ok, true)

  const over = 'a'.repeat(12001)
  const result = validateInputText(over)
  assert.equal(result.ok, false)
  assert.equal(result.code, 'INPUT_TOO_LARGE')
  assert.match(result.message, /12000/)
  assert.equal(countCodePoints('a😀b'), 3)
})

test('Enter 提交规则：Shift/Ctrl/Meta/Alt、输入法组合、229、重复按键均不提交', () => {
  assert.equal(shouldSubmitOnEnter({ key: 'Enter' }), true)
  assert.equal(shouldSubmitOnEnter({ key: 'Enter', shiftKey: true }), false)
  assert.equal(shouldSubmitOnEnter({ key: 'Enter', ctrlKey: true }), false)
  assert.equal(shouldSubmitOnEnter({ key: 'Enter', metaKey: true }), false)
  assert.equal(shouldSubmitOnEnter({ key: 'Enter', altKey: true }), false)
  assert.equal(shouldSubmitOnEnter({ key: 'Enter', isComposing: true }), false)
  assert.equal(shouldSubmitOnEnter({ key: 'Enter', keyCode: 229 }), false)
  assert.equal(shouldSubmitOnEnter({ key: 'Enter', repeat: true }), false)
  assert.equal(shouldSubmitOnEnter({ key: 'a' }), false)
  assert.equal(shouldSubmitOnEnter({ key: 'Process' }), false)
  assert.equal(shouldSubmitOnEnter({ key: 'Enter', keyCode: 13 }), true)
})

test('请求 ID 是合法 UUID v4 且每次调用不同', () => {
  const a = createRequestId()
  const b = createRequestId()
  assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)
  assert.notEqual(a, b)
})
