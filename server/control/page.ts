/**
 * 控制面极简启动加载页（自包含，不依赖外部资源，不加载官方 Host 任何脚本）。
 *
 * 认证与直达流程：
 * - `/#bootstrap=<一次性码>` → 立即 history.replaceState 清除 → POST /local/v1/control/session
 * - 直接打开或刷新（无 fragment）→ POST /local/v1/control/reenter 或复用同标签页 sessionStorage token
 * - 成功后立即自动进入目标空间（优先 #space=<id>，其次 space-main，否则首个 mounted 空间），
 *   整页跳转到官方 Host 自己的带认证入口 URL（不 iframe、不代理、不展示旧空间选择面板）。
 */

export const CONTROL_PAGE_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <title>正在进入空间 · 不加班 AI 工作台</title>
  <link rel="stylesheet" href="/control/app.css">
  <script src="/control/app.js" defer></script>
</head>
<body>
  <main class="loader-shell" id="control-shell" data-control-view="booting">
    <section class="loader-only" id="loading" aria-live="polite" aria-label="正在进入空间">
      <div class="spinner" aria-hidden="true"></div>
    </section>

    <section class="loader-card loader-error" id="auth-error" hidden>
      <h1 class="loader-title">暂时无法进入空间</h1>
      <p class="loader-sub" id="auth-error-text">请确认不加班 AI 工作台正在运行，然后重试。</p>
      <button type="button" class="retry-btn" id="retry-btn">重新进入</button>
    </section>
  </main>
</body>
</html>
`

export const CONTROL_PAGE_CSS = `:root {
  color-scheme: light dark;
  --bg: #f4f5f7;
  --card: #ffffff;
  --border: rgba(9, 9, 11, 0.08);
  --text: #0f1115;
  --muted: #63666e;
  --accent: #ff6400;
  --accent-track: rgba(255, 100, 0, 0.14);
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #0e0f11;
    --card: #15171b;
    --border: rgba(255, 255, 255, 0.08);
    --text: #f5f6f7;
    --muted: #9aa0aa;
    --accent: #ff7a24;
    --accent-track: rgba(255, 122, 36, 0.2);
  }
}
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; }
body {
  background: var(--bg);
  color: var(--text);
  font: 14px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  -webkit-font-smoothing: antialiased;
}
[hidden] { display: none !important; }
.loader-shell {
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}
.loader-card {
  width: min(320px, 100%);
  padding: 28px 24px 24px;
  border-radius: 16px;
  background: var(--card);
  border: 1px solid var(--border);
  box-shadow: 0 12px 32px -18px rgba(0, 0, 0, 0.14);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 8px;
}
.loader-only {
  display: flex;
  align-items: center;
  justify-content: center;
}
.spinner {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2.5px solid var(--accent-track);
  border-top-color: var(--accent);
  animation: no996-spin 0.72s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}
@keyframes no996-spin {
  to { transform: rotate(360deg); }
}
.loader-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.loader-sub {
  margin: 0;
  font-size: 12.5px;
  color: var(--muted);
  line-height: 1.55;
  overflow-wrap: anywhere;
}
.retry-btn {
  margin-top: 10px;
  height: 32px;
  padding: 0 18px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
}
.retry-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--accent-track);
}
.retry-btn:active { transform: scale(0.98); }
.retry-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) {
  .spinner { animation-duration: 1.8s; }
  .retry-btn { transition: none; }
}
`

const APP_JS_LINES: string[] = [
  "(function () {",
  "  'use strict'",
  "  var STORAGE_KEY = 'no996.control.session.v1'",
  "  var token = null",
  "  var tokenExpiresAt = 0",
  "  var windowState = null",
  "  var requestedSpaceId = null",
  "",
  "  function $(id) { return document.getElementById(id) }",
  "  function setText(id, text) { var node = $(id); if (node) node.textContent = text }",
  "  function show(id, visible) { var node = $(id); if (node) node.hidden = !visible }",
  "  function setStatus(title, sub) {",
  "    setText('loader-title', title)",
  "    setText('loader-sub', sub)",
  "    show('auth-error', false)",
  "    show('loading', true)",
  "    var shell = $('control-shell')",
  "    if (shell) shell.dataset.controlView = 'booting'",
  "  }",
  "  function showError(message) {",
  "    setText('auth-error-text', message || '无法进入工作空间，请确认工作台正在运行后重试。')",
  "    show('loading', false)",
  "    show('auth-error', true)",
  "    var shell = $('control-shell')",
  "    if (shell) shell.dataset.controlView = 'error'",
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
  "  function api(path, options) {",
  "    var opts = options || {}",
  "    var headers = { accept: 'application/json' }",
  "    if (opts.auth !== false && token) headers.authorization = 'Bearer ' + token",
  "    var init = { method: opts.method || 'GET', headers: headers, cache: 'no-store', credentials: 'same-origin' }",
  "    if (opts.body !== undefined) {",
  "      headers['content-type'] = 'application/json'",
  "      init.body = JSON.stringify(opts.body)",
  "    }",
  "    return fetch(path, init).then(function (res) {",
  "      return res.json().catch(function () { return null }).then(function (payload) {",
  "        return { status: res.status, payload: payload }",
  "      })",
  "    })",
  "  }",
  "  function payloadError(res, fallback) {",
  "    var err = res && res.payload && res.payload.error",
  "    var error = new Error(err && err.message ? err.message : fallback)",
  "    error.code = err && err.code ? err.code : 'REQUEST_FAILED'",
  "    error.status = res ? res.status : 0",
  "    return error",
  "  }",
  "  function safeHostUrl(raw) {",
  "    var parsed = new URL(raw)",
  "    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('空间入口协议不受支持。')",
  "    if (parsed.username || parsed.password) throw new Error('空间入口地址无效。')",
  "    return parsed.href",
  "  }",
  "",
  "  async function exchange(code) {",
  "    var res = await api('/local/v1/control/session', { method: 'POST', auth: false, body: { code: code } })",
  "    if (!res.payload || res.payload.ok !== true || !res.payload.value) throw payloadError(res, '入口授权无效或已过期。')",
  "    token = res.payload.value.accessToken",
  "    tokenExpiresAt = Date.parse(res.payload.value.expiresAt)",
  "    writeSession()",
  "  }",
  "  async function localReenter() {",
  "    var res = await api('/local/v1/control/reenter', { method: 'POST', auth: false, body: {} })",
  "    if (!res.payload || res.payload.ok !== true || !res.payload.value) throw payloadError(res, '本地工作台尚未就绪。')",
  "    token = res.payload.value.accessToken",
  "    tokenExpiresAt = Date.parse(res.payload.value.expiresAt)",
  "    writeSession()",
  "  }",
  "  async function ensureWindow() {",
  "    if (windowState && windowState.windowId) {",
  "      var got = await api('/local/v1/windows/' + encodeURIComponent(windowState.windowId))",
  "      if (got.status === 401) { clearSession(); throw payloadError(got, '入口授权已过期。') }",
  "      if (got.payload && got.payload.ok === true && got.payload.value && got.payload.value.window) {",
  "        windowState = got.payload.value.window",
  "        writeSession()",
  "        return",
  "      }",
  "    }",
  "    var created = await api('/local/v1/windows', { method: 'POST', body: {} })",
  "    if (created.status === 401) { clearSession(); throw payloadError(created, '入口授权已过期。') }",
  "    if (!created.payload || created.payload.ok !== true || !created.payload.value) throw payloadError(created, '创建窗口会话失败。')",
  "    windowState = created.payload.value.window",
  "    writeSession()",
  "  }",
  "  async function loadSpaces() {",
  "    var res = await api('/local/v1/spaces')",
  "    if (res.status === 401) { clearSession(); throw payloadError(res, '入口授权已过期。') }",
  "    if (!res.payload || res.payload.ok !== true || !res.payload.value) throw payloadError(res, '读取工作空间列表失败。')",
  "    return res.payload.value.spaces || []",
  "  }",
  "  function pickTargetSpace(list) {",
  "    if (requestedSpaceId) {",
  "      for (var i = 0; i < list.length; i += 1) {",
  "        if (list[i].summary && list[i].summary.mounted && list[i].summary.id === requestedSpaceId) return list[i]",
  "      }",
  "    }",
  "    for (var j = 0; j < list.length; j += 1) {",
  "      if (list[j].summary && list[j].summary.mounted && list[j].summary.id === 'space-main') return list[j]",
  "    }",
  "    for (var k = 0; k < list.length; k += 1) {",
  "      if (list[k].summary && list[k].summary.mounted) return list[k]",
  "    }",
  "    return null",
  "  }",
  "  async function enterSpace(spaceId) {",
  "    setStatus('正在进入空间', '正在初始化工作空间，请稍候…')",
  "    var res = await api('/local/v1/spaces/' + encodeURIComponent(spaceId) + '/activate', {",
  "      method: 'POST',",
  "      body: { windowId: windowState.windowId, expectedEpoch: typeof windowState.epoch === 'number' ? windowState.epoch : 0 }",
  "    })",
  "    if (res.status === 401) { clearSession(); throw payloadError(res, '入口授权已过期。') }",
  "    if (!res.payload || res.payload.ok !== true || !res.payload.value) throw payloadError(res, '进入空间失败，请重试。')",
  "    var value = res.payload.value",
  "    if (value.window) { windowState = value.window; writeSession() }",
  "    var entryUrl = value.entry && value.entry.url ? value.entry.url : value.entryUrl",
  "    var url = safeHostUrl(entryUrl)",
  "    window.location.replace(url)",
  "  }",
  "",
  "  async function boot() {",
  "    setStatus('正在进入空间', '正在初始化工作空间，请稍候…')",
  "    var hash = window.location.hash || ''",
  "    var params = new URLSearchParams(hash.replace(/^#/, ''))",
  "    var code = params.get('bootstrap')",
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
  "    try {",
  "      if (code) {",
  "        token = null",
  "        tokenExpiresAt = 0",
  "        try {",
  "          await exchange(code)",
  "        } catch (exchangeErr) {",
  "          if (!exchangeErr || exchangeErr.code !== 'CONTROL_UNAUTHORIZED') throw exchangeErr",
  "          await localReenter()",
  "        }",
  "      } else if (!token) {",
  "        await localReenter()",
  "      }",
  "      await ensureWindow()",
  "      var spaces = await loadSpaces()",
  "      var target = pickTargetSpace(spaces)",
  "      if (!target) { showError('未找到可用的默认工作空间，请重启工作台后重试。'); return }",
  "      await enterSpace(target.summary.id)",
  "    } catch (err) {",
  "      if (err && (err.status === 401 || err.code === 'CONTROL_UNAUTHORIZED')) {",
  "        clearSession()",
  "        try {",
  "          await localReenter()",
  "          await ensureWindow()",
  "          var retrySpaces = await loadSpaces()",
  "          var retryTarget = pickTargetSpace(retrySpaces)",
  "          if (retryTarget) { await enterSpace(retryTarget.summary.id); return }",
  "        } catch (retryErr) {",
  "          showError(retryErr && retryErr.message ? retryErr.message : '无法进入工作空间，请重试。')",
  "          return",
  "        }",
  "      }",
  "      showError(err && err.message ? err.message : '无法进入工作空间，请确认不加班 AI 工作台正在运行。')",
  "    }",
  "  }",
  "",
  "  var retryBtn = $('retry-btn')",
  "  if (retryBtn) retryBtn.addEventListener('click', function () { clearSession(); boot() })",
  "  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot)",
  "  else boot()",
  "})()",
]

export const CONTROL_PAGE_JS = `${APP_JS_LINES.join('\n')}\n`
