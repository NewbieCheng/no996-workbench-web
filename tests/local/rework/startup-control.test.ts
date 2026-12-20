/**
 * 返工 01：控制页在自动进入官方工作空间时不闪现旧“正在读取本地空间”欢迎页。
 * 仅核对静态入口与脚本基础约束；真实浏览器冷启动/失败回退由 e2e-rework 验证。
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { CONTROL_PAGE_HTML, CONTROL_PAGE_JS } from '../../../server/control/page.ts'

test('控制页已移除旧空间选择面板，改为极简加载并自动进入空间', () => {
  assert.match(CONTROL_PAGE_HTML, /id="control-shell" data-control-view="booting"/)
  assert.match(CONTROL_PAGE_HTML, /正在进入空间/)
  assert.match(CONTROL_PAGE_HTML, /class="spinner"/)
  assert.doesNotMatch(CONTROL_PAGE_HTML, /选择工作空间|workspace-ui|create-form|解除挂载|插件策略|仅启动/)
  assert.doesNotMatch(CONTROL_PAGE_JS, /PLUGIN_POLICY_OPTIONS|create-form|解除挂载|仅启动/)
  assert.match(CONTROL_PAGE_JS, /function pickTargetSpace\(/)
  assert.match(CONTROL_PAGE_JS, /await enterSpace\(target\.summary\.id\)/)
})

test('返工 01 控制页脚本仍能解析，安全入口字段未被移除', () => {
  assert.doesNotThrow(() => new vm.Script(CONTROL_PAGE_JS))
  assert.match(CONTROL_PAGE_JS, /local\/v1\/control\/reenter/)
  assert.match(CONTROL_PAGE_JS, /local\/v1\/control\/session/)
  assert.match(CONTROL_PAGE_JS, /sessionStorage/)
  assert.match(CONTROL_PAGE_JS, /payload\.value\.accessToken/)
  assert.match(CONTROL_PAGE_JS, /payload\.value\.spaces/)
  assert.match(CONTROL_PAGE_JS, /value\.entry && value\.entry\.url/)
  assert.match(CONTROL_PAGE_JS, /expectedEpoch/)
  assert.match(CONTROL_PAGE_JS, /CONTROL_UNAUTHORIZED/)
})
