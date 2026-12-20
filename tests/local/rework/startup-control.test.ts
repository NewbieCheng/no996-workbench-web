/**
 * 返工 01：控制页在自动进入官方工作空间时不闪现旧“正在读取本地空间”欢迎页。
 * 仅核对静态入口与脚本基础约束；真实浏览器冷启动/失败回退由 e2e-rework 验证。
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { CONTROL_PAGE_HTML, CONTROL_PAGE_JS } from '../../../server/control/page.ts'

test('返工 01 控制页默认隐藏启动旧界面但保留显式选择器', () => {
  assert.match(CONTROL_PAGE_HTML, /<main class="shell" id="control-shell" data-control-view="booting">/)
  assert.match(CONTROL_PAGE_HTML, /<header class="top" id="control-top" hidden>/)
  assert.match(CONTROL_PAGE_HTML, /<section id="loading"[^>]*hidden><\/section>/)
  assert.doesNotMatch(CONTROL_PAGE_HTML, /正在读取本地空间|本地空间入口|\u5f53\u524d\u7a7a\u95f4.*\u5207\u6362/)
  assert.match(CONTROL_PAGE_JS, /function showControlChrome\(visible\)/)
  assert.match(CONTROL_PAGE_JS, /if \(hasRequestedSpace \|\| !autoMode\) showControlChrome\(true\)/)
  assert.match(CONTROL_PAGE_JS, /async function boot\(\) \{\s*" \+?\s*showControlChrome\(false\)|showControlChrome\(false\)/)
})

test('返工 01 控制页脚本仍能解析，安全入口字段未被移除', () => {
  assert.doesNotThrow(() => new vm.Script(CONTROL_PAGE_JS))
  assert.match(CONTROL_PAGE_JS, /local\/v1\/control\/reenter/)
  assert.match(CONTROL_PAGE_JS, /local\/v1\/control\/session/)
  assert.match(CONTROL_PAGE_JS, /sessionStorage/)
  assert.match(CONTROL_PAGE_JS, /CONTROL_UNAUTHORIZED/)
})
