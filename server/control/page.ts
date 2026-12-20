/**
 * 控制面静态启动/选择页（自包含，不依赖外部资源，不加载官方 Host 任何脚本）。
 *
 * 认证流程：入口 URL `/#bootstrap=<一次性码>`（可附 `&auto=1`）→ 页面读取 fragment 并
 * 立即 history.replaceState 清除 → 同源 POST /local/v1/control/session 换 Bearer →
 * sessionStorage（仅控制面 origin、每标签页、关闭即清）保存 token 与 windowId →
 * 用户选择空间后整页跳转到官方 Host 自己的带认证入口 URL（不 iframe、不代理）。
 * 直接打开控制页（无 fragment / sessionStorage）时，经同源回环 POST
 * /local/v1/control/reenter 重新取得会话并优先进入 space-main，供任意本机浏览器/面板直达。
 *
 * `auto=1` 仅来自 launcher 的本次启动链接：换票后优先进入 id=space-main，否则第一个
 * mounted 空间；失败则停在安全选择页。普通打开/刷新控制页不自动跳转。
 */

export const CONTROL_PAGE_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <title>不加班 AI 工作台</title>
  <link rel="stylesheet" href="/control/app.css">
  <script src="/control/app.js" defer></script>
</head>
<body>
  <main class="shell" id="control-shell" data-control-view="booting">
    <header class="top" id="control-top" hidden>
      <div class="brand">
        <span class="mark" aria-hidden="true">不</span>
        <div class="brand-text">
          <h1>不加班 AI 工作台</h1>
          <p id="subtitle">选择工作空间</p>
        </div>
      </div>
      <div class="top-actions">
        <span id="connection" class="pill" data-state="idle">正在连接</span>
      </div>
    </header>

    <div id="notice" class="notice" role="status" aria-live="polite" hidden></div>

    <section id="loading" class="panel loading" aria-live="polite" hidden></section>

    <section id="auth-error" class="panel auth-error" hidden>
  <h2>本地入口暂不可用</h2>
  <p id="auth-error-text">请确认不加班 AI 工作台正在运行，然后刷新本页。</p>
  <p class="hint">本页不保存长期凭据；控制服务只在 127.0.0.1 回环地址响应本机请求。</p>
    </section>

    <div id="workspace-ui" hidden>
      <section class="panel toolbar">
        <div class="toolbar-title">
          <h2>选择工作空间</h2>
          <p id="window-info" class="hint"></p>
        </div>
        <form id="create-form" class="create-form" autocomplete="off">
          <label class="sr-only" for="space-label">新空间名称</label>
          <input id="space-label" name="label" maxlength="60" placeholder="工作空间名称" required>
          <button type="submit" class="btn primary">新建</button>
        </form>
      </section>

      <section id="spaces" class="spaces" aria-live="polite"></section>
      <section id="empty" class="panel empty" hidden>
        <p>还没有工作空间。新建一个开始。</p>
      </section>
      <p class="footnote">每个工作空间的会话、资料和设置彼此独立。</p>
    </div>
  </main>
</body>
</html>
`

export const CONTROL_PAGE_CSS = `:root {
  color-scheme: light dark;
  --bg: #f3f1ec;
  --panel: #fffdf8;
  --panel-border: #e4ded2;
  --text: #23201b;
  --muted: #746d61;
  --accent: #d95f2b;
  --accent-strong: #b84a1c;
  --accent-soft: #fbe8dd;
  --ok: #2c7a52;
  --ok-soft: #e1f1e7;
  --danger: #a23b32;
  --danger-soft: #f8e3df;
  --shadow: 0 10px 30px rgba(52, 42, 28, 0.07);
  --radius: 16px;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #171613;
    --panel: #201f1b;
    --panel-border: #34312b;
    --text: #f2ede4;
    --muted: #a49c8e;
    --accent: #f07c43;
    --accent-strong: #ff8e55;
    --accent-soft: #3a261b;
    --ok: #6fd3a0;
    --ok-soft: #1c3328;
    --danger: #ff9186;
    --danger-soft: #3b2220;
    --shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
  }
}
* { box-sizing: border-box; }
html, body { margin: 0; min-height: 100%; }
body {
  background: var(--bg);
  color: var(--text);
  font: 15px/1.55 "Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
}
[hidden] { display: none !important; }
.shell { max-width: 960px; margin: 0 auto; padding: 36px 24px 56px; }
.top { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 24px; }
.brand { display: flex; align-items: center; gap: 14px; min-width: 0; }
.mark {
  width: 44px; height: 44px; border-radius: 13px; flex: 0 0 auto;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--accent); color: #fff; font-weight: 700; font-size: 20px;
  box-shadow: 0 6px 16px rgba(217, 95, 43, 0.3);
}
.brand-text { min-width: 0; }
h1 { margin: 0; font-size: 20px; letter-spacing: 0.02em; font-weight: 650; }
h2 { margin: 0; font-size: 17px; font-weight: 650; }
h3 { margin: 0; font-size: 16px; font-weight: 650; overflow-wrap: anywhere; }
p { margin: 0; }
.brand-text p { color: var(--muted); font-size: 13px; margin-top: 2px; }
.pill {
  display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 999px;
  border: 1px solid var(--panel-border); background: var(--panel); color: var(--muted);
  font-size: 12px; white-space: nowrap;
}
.pill::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: currentColor; opacity: 0.7; }
.pill[data-state="ok"] { color: var(--ok); background: var(--ok-soft); border-color: transparent; }
.pill[data-state="busy"] { color: var(--accent-strong); background: var(--accent-soft); border-color: transparent; }
.panel {
  background: var(--panel); border: 1px solid var(--panel-border); border-radius: var(--radius);
  padding: 18px 20px; box-shadow: var(--shadow);
}
.notice { margin-bottom: 16px; padding: 11px 14px; border-radius: 12px; font-size: 14px; border: 1px solid transparent; }
.notice[data-kind="info"] { background: var(--ok-soft); color: var(--ok); }
.notice[data-kind="error"] { background: var(--danger-soft); color: var(--danger); }
.loading { color: var(--muted); text-align: center; padding: 44px 20px; }
.auth-error h2 { margin-bottom: 8px; }
.auth-error p { color: var(--muted); }
.auth-error .hint { margin-top: 8px; font-size: 13px; }
.hint { color: var(--muted); font-size: 13px; }
.toolbar { display: flex; align-items: center; justify-content: space-between; gap: 18px; flex-wrap: wrap; margin-bottom: 18px; padding: 16px 20px; }
.toolbar-title { min-width: 180px; }
.create-form { display: flex; gap: 10px; flex: 1 1 340px; justify-content: flex-end; }
.create-form input {
  flex: 1 1 auto; min-width: 0; max-width: 320px; padding: 9px 12px; border-radius: 10px;
  border: 1px solid var(--panel-border); background: var(--bg); color: var(--text); font: inherit; outline: none;
}
.create-form input:focus-visible { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.btn {
  appearance: none; border: 1px solid var(--panel-border); border-radius: 10px; padding: 8px 14px;
  background: var(--panel); color: var(--text); font: inherit; font-size: 13.5px; font-weight: 550;
  cursor: pointer; white-space: nowrap; transition: background 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
}
.btn:hover:not(:disabled) { border-color: var(--accent); }
.btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.btn:disabled { opacity: 0.5; cursor: default; }
.btn.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
.btn.primary:hover:not(:disabled) { background: var(--accent-strong); border-color: var(--accent-strong); }
.btn.ghost { background: transparent; }
.btn.danger { color: var(--danger); }
.btn.danger:hover:not(:disabled) { border-color: var(--danger); }
.spaces { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 14px; }
.space-card {
  background: var(--panel); border: 1px solid var(--panel-border); border-radius: var(--radius);
  padding: 17px 18px 15px; box-shadow: var(--shadow); display: flex; flex-direction: column; gap: 10px; min-width: 0;
}
.space-card[data-state="error"] { border-color: color-mix(in srgb, var(--danger) 45%, var(--panel-border)); }
.card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.card-title { min-width: 0; }
.card-meta { color: var(--muted); font-size: 12.5px; margin-top: 3px; overflow-wrap: anywhere; }
.card-badges { display: flex; flex-direction: column; align-items: flex-end; gap: 5px; flex: 0 0 auto; }
.badge { font-size: 11.5px; padding: 3px 8px; border-radius: 999px; background: var(--bg); color: var(--muted); white-space: nowrap; max-width: 210px; overflow: hidden; text-overflow: ellipsis; }
.badge.accent { background: var(--accent-soft); color: var(--accent-strong); }
.badge.mono { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 11px; }
.card-info { color: var(--muted); font-size: 13px; min-height: 20px; }
.card-info:empty { display: none; }
.card-error { color: var(--danger); font-size: 13px; overflow-wrap: anywhere; }
.card-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; padding-top: 4px; }
.policy-toggle-row { display: flex; }
.policy-toggle { flex: 1 1 auto; text-align: left; }
.policy-panel {
  border: 1px solid var(--panel-border); border-radius: 12px; background: var(--bg);
  padding: 12px 13px; display: flex; flex-direction: column; gap: 9px;
}
.policy-note { color: var(--muted); font-size: 12.5px; line-height: 1.5; }
.policy-options { display: flex; flex-direction: column; gap: 6px; }
.policy-option { display: flex; align-items: flex-start; gap: 8px; font-size: 13px; line-height: 1.45; cursor: pointer; }
.policy-option input { margin: 2px 0 0; flex: 0 0 auto; accent-color: var(--accent); width: 15px; height: 15px; }
.policy-option input:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.policy-option-text { min-width: 0; overflow-wrap: anywhere; }
.policy-panel .btn { align-self: flex-start; }
.policy-message { border-radius: 9px; padding: 7px 9px; font-size: 12.5px; overflow-wrap: anywhere; }
.policy-message[data-kind="ok"] { background: var(--ok-soft); color: var(--ok); }
.policy-message[data-kind="error"] { background: var(--danger-soft); color: var(--danger); }
.empty { text-align: center; color: var(--muted); padding: 36px 20px; }
.footnote { margin-top: 22px; color: var(--muted); font-size: 12.5px; text-align: center; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
@media (max-width: 640px) {
  .shell { padding: 22px 14px 40px; }
  .toolbar { align-items: stretch; }
  .create-form { justify-content: stretch; }
  .create-form input { max-width: none; }
  .card-head { flex-direction: column; }
  .card-badges { flex-direction: row; flex-wrap: wrap; align-items: flex-start; }
}
@media (prefers-reduced-motion: reduce) {
  .btn { transition: none; }
}
`

const APP_JS_LINES: string[] = [
  "(function () {",
  "  'use strict'",
  "  var STORAGE_KEY = 'no996.control.session.v1'",
  "  var STATE_LABELS = { stopped: '未运行', starting: '启动中', ready: '运行中', draining: '正在停止', error: '异常' }",
  "  var token = null",
  "  var tokenExpiresAt = 0",
  "  var windowState = null",
  "  var spaces = []",
  "  var busy = false",
  "  var autoMode = false",
  "  var hasRequestedSpace = false",
  "  var requestedSpaceId = null",
  "  var openPolicySpaces = {}",
  "  var policyDrafts = {}",
  "  var policyPending = {}",
  "  var policyMessages = {}",
  "  var PLUGIN_POLICY_OPTIONS = [",
  "    { id: 'no996-workbench-brand', label: '不加班品牌/首页' },",
  "    { id: 'no996-workbench-memory', label: '记忆' },",
  "    { id: 'no996-workbench-knowledge', label: '知识库' },",
  "    { id: 'no996-workbench-business', label: '业务域（stage3/面板/交付）' },",
  "    { id: 'no996-workbench-team-presets', label: '团队岗位预设（29 个 Agent 预设）' }",
  "  ]",
  "  var PLUGIN_POLICY_NOTE = '停用只影响此空间；记忆/团队预设官方 profile 将不再启用，运行中的空间需停止并重新进入后生效；不影响其他空间；不删数据。'",
  "",
  "  function $(id) { return document.getElementById(id) }",
  "  function setText(id, text) { $(id).textContent = text }",
  "  function show(id, visible) { $(id).hidden = !visible }",
  "  function showControlChrome(visible) {",
  "    var shell = $('control-shell')",
  "    var top = $('control-top')",
  "    if (shell) shell.dataset.controlView = visible ? 'chooser' : 'booting'",
  "    if (top) top.hidden = !visible",
  "  }",
  "  function el(tag, className, text) {",
  "    var node = document.createElement(tag)",
  "    if (className) node.className = className",
  "    if (text !== undefined && text !== null) node.textContent = text",
  "    return node",
  "  }",
  "  function makeButton(label, className, handler, disabled) {",
  "    var btn = el('button', 'btn ' + className, label)",
  "    btn.type = 'button'",
  "    btn.disabled = Boolean(disabled)",
  "    btn.addEventListener('click', function () {",
  "      Promise.resolve(handler()).catch(function (err) {",
  "        setNotice('error', fmtError(err))",
  "      })",
  "    })",
  "    return btn",
  "  }",
  "",
  "  function readSession() {",
  "    try {",
  "      var raw = window.sessionStorage.getItem(STORAGE_KEY)",
  "      if (!raw) return null",
  "      var parsed = JSON.parse(raw)",
  "      if (!parsed || typeof parsed.token !== 'string' || typeof parsed.expiresAt !== 'string') return null",
  "      if (Date.parse(parsed.expiresAt) <= Date.now()) return null",
  "      return parsed",
  "    } catch (err) { return null }",
  "  }",
  "  function writeSession() {",
  "    try {",
  "      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({",
  "        token: token,",
  "        expiresAt: new Date(tokenExpiresAt).toISOString(),",
  "        windowId: windowState && windowState.windowId ? windowState.windowId : null",
  "      }))",
  "    } catch (err) { /* 无存储时保持内存态 */ }",
  "  }",
  "  function clearSession() {",
  "    token = null",
  "    tokenExpiresAt = 0",
  "    windowState = null",
  "    try { window.sessionStorage.removeItem(STORAGE_KEY) } catch (err) { /* ignore */ }",
  "  }",
  "",
  "  function setNotice(kind, text) {",
  "    var node = $('notice')",
  "    if (!text) { node.hidden = true; node.textContent = ''; node.removeAttribute('data-kind'); return }",
  "    node.hidden = false",
  "    node.dataset.kind = kind",
  "    node.textContent = text",
  "  }",
  "  function setConnection(label, state) {",
  "    var pill = $('connection')",
  "    pill.textContent = label",
  "    pill.dataset.state = state || 'idle'",
  "  }",
  "  function fmtError(err) {",
  "    return err && err.message ? err.message : '操作失败，请重试。'",
  "  }",
  "  function policyDisabledIds(summary) {",
  "    return Array.isArray(summary && summary.disabledPlugins) ? summary.disabledPlugins : []",
  "  }",
  "  function policyDraftFromSummary(summary) {",
  "    var disabled = policyDisabledIds(summary)",
  "    var draft = {}",
  "    for (var i = 0; i < PLUGIN_POLICY_OPTIONS.length; i += 1) {",
  "      draft[PLUGIN_POLICY_OPTIONS[i].id] = disabled.indexOf(PLUGIN_POLICY_OPTIONS[i].id) === -1",
  "    }",
  "    return draft",
  "  }",
  "  function copyPolicyDraft(draft) {",
  "    var copy = {}",
  "    for (var i = 0; i < PLUGIN_POLICY_OPTIONS.length; i += 1) {",
  "      copy[PLUGIN_POLICY_OPTIONS[i].id] = draft[PLUGIN_POLICY_OPTIONS[i].id] !== false",
  "    }",
  "    return copy",
  "  }",
  "  function policyDraftFor(summary) {",
  "    var draft = policyDrafts[summary.id]",
  "    if (!draft) {",
  "      draft = policyDraftFromSummary(summary)",
  "      policyDrafts[summary.id] = draft",
  "    }",
  "    return draft",
  "  }",
  "  function showAuthError(message) {",
  "    setText('auth-error-text', message || '入口授权无效或已过期，请从本机启动器重新打开入口。')",
  "    show('loading', false)",
  "    show('workspace-ui', false)",
  "    show('auth-error', true)",
  "    showControlChrome(true)",
  "    setConnection('需要重新进入', 'idle')",
  "  }",
  "",
  "  async function api(path, opts) {",
  "    opts = opts || {}",
  "    var headers = { 'Accept': 'application/json' }",
  "    if (opts.body !== undefined) headers['Content-Type'] = 'application/json'",
  "    if (token) headers['Authorization'] = 'Bearer ' + token",
  "    var init = {",
  "      method: opts.method || 'GET',",
  "      headers: headers,",
  "      credentials: 'omit',",
  "      cache: 'no-store'",
  "    }",
  "    if (opts.body !== undefined) init.body = JSON.stringify(opts.body)",
  "    var res = await fetch(path, init)",
  "    var payload = null",
  "    try { payload = await res.json() } catch (err) { payload = null }",
  "    if (res.status === 401) {",
  "      clearSession()",
  "      var unauthorized = new Error('入口授权已失效，请从本机启动器重新打开入口。')",
  "      unauthorized.code = 'CONTROL_UNAUTHORIZED'",
  "      throw unauthorized",
  "    }",
  "    return { status: res.status, payload: payload }",
  "  }",
  "  function payloadError(result, fallback) {",
  "    if (result && result.payload && result.payload.error) {",
  "      var error = new Error(result.payload.error.message || fallback)",
  "      error.code = result.payload.error.code",
  "      return error",
  "    }",
  "    return new Error(fallback)",
  "  }",
  "",
  "  async function exchange(code) {",
  "    var result = await api('/local/v1/control/session', { method: 'POST', body: { code: code } })",
  "    if (result.status !== 200 || !result.payload || result.payload.ok !== true) {",
  "      throw new Error('入口授权无效或已过期，请从本机启动器重新打开入口。')",
  "    }",
  "    token = result.payload.value.accessToken",
  "    tokenExpiresAt = Date.parse(result.payload.value.expiresAt)",
  "  }",
  "  async function localReenter() {",
  "    var result = await api('/local/v1/control/reenter', { method: 'POST', body: {} })",
  "    if (result.status !== 200 || !result.payload || result.payload.ok !== true) {",
  "      throw new Error('无法自动恢复本地入口授权，请确认不加班 AI 工作台仍在运行，然后刷新本页。')",
  "    }",
  "    token = result.payload.value.accessToken",
  "    tokenExpiresAt = Date.parse(result.payload.value.expiresAt)",
  "  }",
  "",
  "  async function ensureWindow() {",
  "    var stored = readSession()",
  "    var candidates = []",
  "    if (windowState && windowState.windowId) candidates.push(windowState.windowId)",
  "    if (stored && stored.windowId) candidates.push(stored.windowId)",
  "    for (var i = 0; i < candidates.length; i += 1) {",
  "      var id = candidates[i]",
  "      if (!id) continue",
  "      var got = await api('/local/v1/windows/' + encodeURIComponent(id))",
  "      if (got.status === 200 && got.payload && got.payload.ok === true) {",
  "        windowState = got.payload.value.window",
  "        writeSession()",
  "        return windowState",
  "      }",
  "    }",
  "    var created = await api('/local/v1/windows', { method: 'POST', body: {} })",
  "    if (!created.payload || created.payload.ok !== true) throw payloadError(created, '无法注册本地窗口。')",
  "    windowState = created.payload.value.window",
  "    writeSession()",
  "    return windowState",
  "  }",
  "",
  "  async function refreshWindow() {",
  "    if (!windowState) return",
  "    var got = await api('/local/v1/windows/' + encodeURIComponent(windowState.windowId))",
  "    if (got.status === 200 && got.payload && got.payload.ok === true) {",
  "      windowState = got.payload.value.window",
  "      writeSession()",
  "    } else if (got.status === 404) {",
  "      windowState = null",
  "      await ensureWindow()",
  "    }",
  "  }",
  "",
  "  async function loadSpaces() {",
  "    var res = await api('/local/v1/spaces')",
  "    if (!res.payload || res.payload.ok !== true) throw payloadError(res, '无法读取空间列表。')",
  "    return res.payload.value.spaces",
  "  }",
  "",
  "  async function refreshState() {",
  "    await refreshWindow()",
  "    spaces = await loadSpaces()",
  "    writeSession()",
  "  }",
  "",
  "  function postAction(path, body, successMessage) {",
  "    return api(path, { method: 'POST', body: body || {} }).then(function (res) {",
  "      if (!res.payload || res.payload.ok !== true) throw payloadError(res, '操作失败，请重试。')",
  "      return successMessage || '操作完成。'",
  "    })",
  "  }",
  "",
  "  async function runAction(fn) {",
  "    if (busy) return",
  "    busy = true",
  "    setNotice('', '')",
  "    render()",
  "    var message = null",
  "    try {",
  "      message = await fn()",
  "      if (message) setNotice('info', message)",
  "    } catch (err) {",
  "      if (err && err.code === 'CONTROL_UNAUTHORIZED') { busy = false; showAuthError(err.message); return }",
  "      setNotice('error', fmtError(err))",
  "    }",
  "    busy = false",
  "    try {",
  "      await refreshState()",
  "    } catch (err) {",
  "      if (err && err.code === 'CONTROL_UNAUTHORIZED') { showAuthError(err.message); return }",
  "      setNotice('error', fmtError(err))",
  "    }",
  "    render()",
  "  }",
  "",
  "  async function refreshAfterEnterFailure(payload) {",
  "    if (payload && payload.window) { windowState = payload.window; writeSession() }",
  "    try { await refreshState() } catch (err) { /* 保留当前可见状态 */ }",
  "    render()",
  "  }",
  "",
  "  async function enterSpace(spaceId) {",
  "    if (busy) return",
  "    busy = true",
  "    setNotice('', '')",
  "    setConnection('正在进入空间', 'busy')",
  "    render()",
  "    try {",
  "      await ensureWindow()",
  "      await refreshWindow()",
  "      var res = await api('/local/v1/spaces/' + encodeURIComponent(spaceId) + '/activate', {",
  "        method: 'POST',",
  "        body: { windowId: windowState.windowId, expectedEpoch: windowState.epoch }",
  "      })",
  "      if (res.payload && res.payload.ok === true) {",
  "        // 整页导航到目标空间官方 Host 自己的带认证入口；不代理、不嵌入。",
  "        window.location.href = res.payload.value.entry.url",
  "        return",
  "      }",
  "      busy = false",
  "      setConnection('已连接', 'ok')",
  "      var message = res.payload && res.payload.error ? res.payload.error.message : '进入空间失败，请重新选择。'",
  "      setNotice('error', message + ' 已回到安全选择页。')",
  "      showControlChrome(true)",
  "      await refreshAfterEnterFailure(res.payload)",
  "    } catch (err) {",
  "      busy = false",
  "      setConnection('已连接', 'ok')",
  "      if (err && err.code === 'CONTROL_UNAUTHORIZED') { showAuthError(err.message); return }",
  "      setNotice('error', fmtError(err) + ' 已回到安全选择页。')",
  "      showControlChrome(true)",
  "      try { await refreshAfterEnterFailure(null) } catch (ignored) { /* ignore */ }",
  "    }",
  "  }",
  "",
  "  async function autoEnter() {",
  "    var target = null",
  "    for (var i = 0; i < spaces.length; i += 1) {",
  "      if (spaces[i].summary.mounted && spaces[i].summary.id === 'space-main') { target = spaces[i]; break }",
  "    }",
  "    if (!target) {",
  "      for (var j = 0; j < spaces.length; j += 1) {",
  "        if (spaces[j].summary.mounted) { target = spaces[j]; break }",
  "      }",
  "    }",
  "    if (!target) {",
  "      showControlChrome(true)",
  "      setNotice('info', '还没有已挂载的空间，请先新建一个空空间。')",
  "      return",
  "    }",
  "    await enterSpace(target.summary.id)",
  "  }",
  "",
  "  async function savePluginPolicy(spaceId) {",
  "    if (policyPending[spaceId]) return",
  "    var view = null",
  "    for (var i = 0; i < spaces.length; i += 1) {",
  "      if (spaces[i] && spaces[i].summary && spaces[i].summary.id === spaceId) { view = spaces[i]; break }",
  "    }",
  "    if (!view) { setNotice('error', '没有找到要保存插件策略的空间。'); return }",
  "    var previousDisabled = policyDisabledIds(view.summary).slice()",
  "    var draft = policyDraftFor(view.summary)",
  "    var snapshot = copyPolicyDraft(draft)",
  "    var disabled = []",
  "    for (var j = 0; j < PLUGIN_POLICY_OPTIONS.length; j += 1) {",
  "      var optionId = PLUGIN_POLICY_OPTIONS[j].id",
  "      if (snapshot[optionId] === false) disabled.push(optionId)",
  "    }",
  "    policyPending[spaceId] = true",
  "    policyMessages[spaceId] = null",
  "    setNotice('', '')",
  "    render()",
  "    try {",
  "      var res = await api('/local/v1/spaces/' + encodeURIComponent(spaceId) + '/plugin-policy', {",
  "        method: 'POST',",
  "        body: { disabledPlugins: disabled }",
  "      })",
  "      if (res.status !== 200 || !res.payload || res.payload.ok !== true) {",
  "        throw payloadError(res, '保存插件策略失败，请重试。')",
  "      }",
  "      var value = res.payload.value || {}",
  "      var saved = Array.isArray(value.disabledPlugins) ? value.disabledPlugins.slice() : disabled.slice()",
  "      for (var k = 0; k < spaces.length; k += 1) {",
  "        if (spaces[k] && spaces[k].summary && spaces[k].summary.id === spaceId) {",
  "          if (value.space && value.space.summary) spaces[k] = value.space",
  "          spaces[k].summary.disabledPlugins = saved.slice()",
  "          break",
  "        }",
  "      }",
  "      // 保存期间若服务端结果与提交快照一致且没有更新的未保存勾选变化，才同步草稿；否则保留用户更新的勾选。",
  "      var currentDraft = policyDrafts[spaceId]",
  "      var unchanged = true",
  "      if (currentDraft) {",
  "        for (var m = 0; m < PLUGIN_POLICY_OPTIONS.length; m += 1) {",
  "          var key = PLUGIN_POLICY_OPTIONS[m].id",
  "          if (Boolean(currentDraft[key]) !== Boolean(snapshot[key])) { unchanged = false; break }",
  "        }",
  "      }",
  "      if (unchanged) {",
  "        var nextDraft = {}",
  "        for (var n = 0; n < PLUGIN_POLICY_OPTIONS.length; n += 1) {",
  "          nextDraft[PLUGIN_POLICY_OPTIONS[n].id] = saved.indexOf(PLUGIN_POLICY_OPTIONS[n].id) === -1",
  "        }",
  "        policyDrafts[spaceId] = nextDraft",
  "      }",
  "      var newlyDisabled = false",
  "      var newlyEnabled = false",
  "      for (var p = 0; p < PLUGIN_POLICY_OPTIONS.length; p += 1) {",
  "        var pid = PLUGIN_POLICY_OPTIONS[p].id",
  "        var wasDisabled = previousDisabled.indexOf(pid) !== -1",
  "        var isDisabled = saved.indexOf(pid) !== -1",
  "        if (isDisabled && !wasDisabled) newlyDisabled = true",
  "        if (!isDisabled && wasDisabled) newlyEnabled = true",
  "      }",
  "      var outcome = newlyDisabled && newlyEnabled",
  "        ? '启用/停用已保存'",
  "        : (newlyEnabled ? '启用已保存' : (newlyDisabled ? '停用已保存' : (saved.length > 0 ? '停用已保存' : '启用已保存')))",
  "      var message = outcome + (value.restartRequired === true",
  "        ? '；当前空间正在运行，请停止后重新进入使其生效。'",
  "        : '；下次启动生效。')",
  "      policyMessages[spaceId] = { kind: 'ok', text: message }",
  "      setNotice('info', message)",
  "    } catch (err) {",
  "      if (err && err.code === 'CONTROL_UNAUTHORIZED') {",
  "        policyPending[spaceId] = false",
  "        showAuthError(err.message)",
  "        return",
  "      }",
  "      var literal = fmtError(err)",
  "      policyMessages[spaceId] = { kind: 'error', text: '保存失败：' + literal }",
  "      setNotice('error', literal)",
  "    }",
  "    policyPending[spaceId] = false",
  "    render()",
  "  }",
  "",
  "  function render() {",
  "    var container = $('spaces')",
  "    if (!container) return",
  "    container.textContent = ''",
  "    var infoNode = $('window-info')",
  "    if (windowState) {",
  "      var activeLabel = windowState.active ? ' · 当前绑定 ' + windowState.active.spaceId : ' · 尚未绑定空间'",
  "      if (windowState.status === 'safe-selection') activeLabel = ' · 安全选择页（可重新选择空间）'",
  "      infoNode.textContent = '窗口 ' + windowState.windowId.slice(0, 14) + ' · 代次 ' + windowState.epoch + activeLabel",
  "    } else {",
  "      infoNode.textContent = ''",
  "    }",
  "    if (spaces.length === 0) { show('empty', true); return }",
  "    show('empty', false)",
  "    spaces.forEach(function (view) {",
  "      var s = view.summary",
  "      var inst = view.instance",
  "      var card = el('article', 'space-card')",
  "      card.dataset.state = s.state",
  "      var head = el('div', 'card-head')",
  "      var titleWrap = el('div', 'card-title')",
  "      titleWrap.appendChild(el('h3', '', s.label))",
  "      var metaText = s.id + ' · ' + (STATE_LABELS[s.state] || s.state) + (s.mounted ? '' : ' · 已解除挂载')",
  "      titleWrap.appendChild(el('p', 'card-meta', metaText))",
  "      head.appendChild(titleWrap)",
  "      var badges = el('div', 'card-badges')",
  "      var activeHere = Boolean(windowState && windowState.active && windowState.active.spaceId === s.id)",
  "      if (activeHere) badges.appendChild(el('span', 'badge accent', '当前窗口'))",
  "      if (inst.running && inst.endpoint) badges.appendChild(el('span', 'badge mono', inst.endpoint.origin))",
  "      else if (s.mounted) badges.appendChild(el('span', 'badge', '未运行'))",
  "      if (!s.mounted) badges.appendChild(el('span', 'badge', '已解除挂载'))",
  "      head.appendChild(badges)",
  "      card.appendChild(head)",
  "",
  "      var detailParts = []",
  "      if (inst.running) detailParts.push('活跃任务 ' + inst.activity.activeTasks + ' · 待审批 ' + inst.activity.pendingApprovals)",
  "      if (view.windows.length > 0) detailParts.push('绑定窗口 ' + view.windows.length)",
  "      if (!s.mounted) detailParts.push('数据保留，重新挂载后仍从原目录恢复')",
  "      var detail = el('p', 'card-info', detailParts.join(' · '))",
  "      card.appendChild(detail)",
  "      if (s.lastError) card.appendChild(el('p', 'card-error', '上次错误：' + s.lastError.message))",
  "",
  "      var actions = el('div', 'card-actions')",
  "      var sid = encodeURIComponent(s.id)",
  "      if (!s.mounted) {",
  "        actions.appendChild(makeButton('重新挂载', '', function () {",
  "          return runAction(function () {",
  "            return postAction('/local/v1/spaces/' + sid + '/remount', {}, '已重新挂载「' + s.label + '」，尚未启动。')",
  "          })",
  "        }, busy))",
  "      } else {",
  "        actions.appendChild(makeButton(activeHere ? '回到该空间' : '进入空间', 'primary', function () {",
  "          return enterSpace(s.id)",
  "        }, busy))",
  "        if (!inst.running) {",
  "          actions.appendChild(makeButton('仅启动', 'ghost', function () {",
  "            return runAction(function () {",
  "              return postAction('/local/v1/spaces/' + sid + '/start', {}, '已启动「' + s.label + '」。')",
  "            })",
  "          }, busy))",
  "        } else {",
  "          actions.appendChild(makeButton('停止', 'ghost', function () {",
  "            return runAction(function () {",
  "              return postAction('/local/v1/spaces/' + sid + '/stop', {}, '已停止「' + s.label + '」。')",
  "            })",
  "          }, busy))",
  "        }",
  "        actions.appendChild(makeButton('解除挂载', 'ghost danger', function () {",
  "          return runAction(function () {",
  "            return postAction('/local/v1/spaces/' + sid + '/unmount', {}, '已解除挂载「' + s.label + '」，数据仍保留在磁盘上。')",
  "          })",
  "        }, busy))",
  "      }",
  "      card.appendChild(actions)",
  "      var policyOpen = Boolean(openPolicySpaces[s.id])",
  "      var disabledCount = policyDisabledIds(s).length",
  "      var toggleRow = el('div', 'policy-toggle-row')",
  "      var policyToggle = el('button', 'btn ghost policy-toggle', '插件策略' + (disabledCount > 0 ? '（已停用 ' + disabledCount + ' 项）' : ''))",
  "      policyToggle.type = 'button'",
  "      policyToggle.setAttribute('data-plugin-policy-toggle', s.id)",
  "      policyToggle.setAttribute('aria-expanded', policyOpen ? 'true' : 'false')",
  "      policyToggle.setAttribute('aria-controls', 'plugin-policy-panel-' + s.id)",
  "      policyToggle.addEventListener('click', function () {",
  "        openPolicySpaces[s.id] = !openPolicySpaces[s.id]",
  "        if (openPolicySpaces[s.id]) policyDraftFor(s)",
  "        render()",
  "      })",
  "      toggleRow.appendChild(policyToggle)",
  "      card.appendChild(toggleRow)",
  "      if (policyOpen) {",
  "        var panel = el('div', 'policy-panel')",
  "        panel.id = 'plugin-policy-panel-' + s.id",
  "        panel.setAttribute('data-plugin-policy-panel', s.id)",
  "        panel.setAttribute('role', 'group')",
  "        panel.setAttribute('aria-label', '插件策略：' + s.label)",
  "        panel.appendChild(el('p', 'policy-note', PLUGIN_POLICY_NOTE))",
  "        var options = el('div', 'policy-options')",
  "        var draft = policyDraftFor(s)",
  "        var pending = Boolean(policyPending[s.id])",
  "        var locked = pending || busy",
  "        PLUGIN_POLICY_OPTIONS.forEach(function (opt) {",
  "          var row = el('label', 'policy-option')",
  "          var input = el('input', 'policy-checkbox')",
  "          input.type = 'checkbox'",
  "          input.checked = draft[opt.id] !== false",
  "          input.disabled = locked",
  "          input.setAttribute('data-plugin-policy-checkbox', opt.id)",
  "          input.setAttribute('data-plugin-policy-space', s.id)",
  "          input.addEventListener('change', function () {",
  "            var current = policyDraftFor(s)",
  "            current[opt.id] = Boolean(input.checked)",
  "          })",
  "          row.appendChild(input)",
  "          row.appendChild(el('span', 'policy-option-text', opt.label + '（' + opt.id + '）'))",
  "          options.appendChild(row)",
  "        })",
  "        panel.appendChild(options)",
  "        var saveButton = el('button', 'btn primary', pending ? '正在保存…' : '保存插件策略')",
  "        saveButton.type = 'button'",
  "        saveButton.setAttribute('data-plugin-policy-save', s.id)",
  "        saveButton.disabled = locked",
  "        saveButton.addEventListener('click', function () {",
  "          savePluginPolicy(s.id).catch(function (err) {",
  "            policyPending[s.id] = false",
  "            setNotice('error', fmtError(err))",
  "            render()",
  "          })",
  "        })",
  "        panel.appendChild(saveButton)",
  "        var policyMessage = policyMessages[s.id]",
  "        if (policyMessage) {",
  "          var messageNode = el('p', 'policy-message', policyMessage.text)",
  "          messageNode.setAttribute('data-plugin-policy-message', s.id)",
  "          messageNode.setAttribute('data-kind', policyMessage.kind)",
  "          messageNode.setAttribute('role', policyMessage.kind === 'error' ? 'alert' : 'status')",
  "          panel.appendChild(messageNode)",
  "        }",
  "        card.appendChild(panel)",
  "      }",
  "      container.appendChild(card)",
  "    })",
  "  }",
  "",
  "  function bindCreateForm() {",
  "    var form = $('create-form')",
  "    form.addEventListener('submit', function (event) {",
  "      event.preventDefault()",
  "      var input = $('space-label')",
  "      var label = input.value.trim()",
  "      if (!label) { setNotice('error', '请填写新空间名称。'); return }",
  "      runAction(async function () {",
  "        var res = await api('/local/v1/spaces', { method: 'POST', body: { label: label } })",
  "        if (!res.payload || res.payload.ok !== true) throw payloadError(res, '新建空间失败。')",
  "        form.reset()",
  "        return '已创建空空间「' + label + '」，尚未启动。'",
  "      })",
  "    })",
  "  }",
  "",
  "  async function boot() {",
  "    showControlChrome(false)",
  "    var hash = window.location.hash || ''",
  "    var params = new URLSearchParams(hash.replace(/^#/, ''))",
  "    var code = params.get('bootstrap')",
  "    autoMode = params.get('auto') === '1'",
  "    hasRequestedSpace = params.has('space')",
  "    requestedSpaceId = params.get('space')",
  "    if (hash) {",
  "      try { window.history.replaceState(null, '', window.location.pathname) } catch (err) { /* ignore */ }",
  "    }",
  "    var stored = readSession()",
  "    if (stored) {",
  "      token = stored.token",
  "      tokenExpiresAt = Date.parse(stored.expiresAt)",
  "      if (stored.windowId) windowState = { windowId: stored.windowId, epoch: 0 }",
  "    }",
  "    bindCreateForm()",
  "    try {",
  "      if (code) {",
  "        token = null",
  "        tokenExpiresAt = 0",
  "        try {",
  "          await exchange(code)",
  "        } catch (exchangeErr) {",
  "          if (!exchangeErr || exchangeErr.code !== 'CONTROL_UNAUTHORIZED') throw exchangeErr",
  "          await localReenter()",
  "          autoMode = true",
  "        }",
  "      } else if (!token) {",
  "        await localReenter()",
  "        autoMode = true",
  "      }",
  "      await ensureWindow()",
  "      spaces = await loadSpaces()",
  "      show('loading', false)",
  "      show('auth-error', false)",
  "      show('workspace-ui', true)",
  "      setConnection('已连接', 'ok')",
  "      render()",
  "      if (hasRequestedSpace || !autoMode) showControlChrome(true)",
  "      if (hasRequestedSpace) {",
  "        var requested = null",
  "        if (requestedSpaceId) {",
  "          for (var ri = 0; ri < spaces.length; ri += 1) {",
  "            if (spaces[ri].summary.mounted && spaces[ri].summary.id === requestedSpaceId) { requested = spaces[ri]; break }",
  "          }",
  "        }",
  "        if (requested) await enterSpace(requested.summary.id)",
  "        else if (requestedSpaceId) setNotice('error', '没有找到已挂载的空间，请从下方重新选择。')",
  "        else setNotice('info', '请选择要进入的工作空间。')",
  "      } else if (autoMode) await autoEnter()",
  "    } catch (err) {",
  "      if (err && err.code === 'CONTROL_UNAUTHORIZED') { showAuthError(err.message); return }",
  "      if (!token) { showAuthError('无法进入本地工作台，请确认不加班 AI 工作台仍在运行，然后刷新本页。'); return }",
  "      show('loading', false)",
  "      show('auth-error', false)",
  "      show('workspace-ui', true)",
  "      showControlChrome(true)",
  "      setConnection('已连接', 'ok')",
  "      setNotice('error', fmtError(err))",
  "      render()",
  "    }",
  "  }",
  "",
  "  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot)",
  "  else boot()",
  "})()",
]

export const CONTROL_PAGE_JS = `${APP_JS_LINES.join('\n')}\n`
