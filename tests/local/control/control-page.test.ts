/**
 * 静态控制页 app.js 的行为验证：在 Node vm + 最小 DOM/fetch/sessionStorage 桩中运行真实的
 * CONTROL_PAGE_JS，对真实控制面 HTTP 服务器与 fake 官方 Host 执行 auto=1 首启直达、
 * 普通选择页、同标签页 sessionStorage 恢复、失败停安全选择页。
 * 注意：这不是真实浏览器；真实 Chrome 的 CSP/Sec-Fetch-Site/官方 Cookie 联调仍由 lead 验证。
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createSpaceManager } from '../../../server/spaces/index.ts'
import { CONTROL_PAGE_JS, createControlServer, type ControlServerHandle } from '../../../server/control/index.ts'
import type { SpaceManager } from '../../../shared/space-contract.ts'
import { createFakeHost } from './fake-host.ts'

class FakeElement {
  id = ''
  tagName = ''
  className = ''
  hidden = false
  disabled = false
  checked = false
  type = ''
  value = ''
  dataset: Record<string, string> = {}
  attributes: Record<string, string> = {}
  children: FakeElement[] = []
  listeners: Record<string, Array<(event: any) => void>> = {}
  private text = ''

  constructor(tag: string) {
    this.tagName = tag.toUpperCase()
  }

  get textContent(): string {
    if (this.children.length === 0) return this.text
    return this.children.map((child) => child.textContent).join('')
  }

  set textContent(value: string) {
    this.text = String(value)
    if (value === '') this.children = []
  }

  appendChild(child: FakeElement): FakeElement {
    this.children.push(child)
    return child
  }

  addEventListener(type: string, handler: (event: any) => void): void {
    ;(this.listeners[type] ??= []).push(handler)
  }

  removeAttribute(name: string): void {
    if (name === 'data-kind') delete this.dataset.kind
  }

  setAttribute(name: string, value: string): void {
    this.attributes[name] = String(value)
    if (name === 'id') this.id = String(value)
  }

  getAttribute(name: string): string | null {
    return Object.prototype.hasOwnProperty.call(this.attributes, name) ? this.attributes[name] : null
  }

  reset(): void {
    this.value = ''
  }

  click(): void {
    for (const handler of this.listeners.click ?? []) handler({ preventDefault() {} })
  }
}

function descendants(node: FakeElement): FakeElement[] {
  const result: FakeElement[] = []
  const visit = (current: FakeElement) => {
    for (const child of current.children) {
      result.push(child)
      visit(child)
    }
  }
  visit(node)
  return result
}

function elementsByAttribute(root: FakeElement, name: string, value?: string): FakeElement[] {
  return descendants(root).filter((node) =>
    Object.prototype.hasOwnProperty.call(node.attributes, name)
    && (value === undefined || node.attributes[name] === value))
}

function toggleCheckbox(node: FakeElement, checked: boolean): void {
  assert.equal(node.tagName, 'INPUT', 'expected a checkbox input')
  assert.equal(node.disabled, false, 'checkbox must be editable')
  node.checked = checked
  for (const handler of node.listeners.change ?? []) handler({ target: node })
}

const ELEMENT_IDS = [
  'notice', 'loading', 'auth-error', 'auth-error-text', 'workspace-ui', 'spaces',
  'empty', 'connection', 'subtitle', 'window-info', 'create-form', 'space-label',
]

interface PageEnv {
  elements: Map<string, FakeElement>
  store: Map<string, string>
  navigatedTo: string | null
  location: { href: string; hash: string; pathname: string }
}

function runPage(
  server: ControlServerHandle,
  options: {
    hash: string
    store?: Map<string, string>
    fetchWrapper?: (
      input: string,
      init: Record<string, any>,
      next: (input: string, init: Record<string, any>) => Promise<any>,
    ) => Promise<any>
  },
): PageEnv {
  const elements = new Map<string, FakeElement>()
  for (const id of ELEMENT_IDS) {
    const node = new FakeElement('div')
    node.id = id
    elements.set(id, node)
  }
  elements.get('notice')!.hidden = true
  elements.get('auth-error')!.hidden = true
  elements.get('workspace-ui')!.hidden = true
  elements.get('empty')!.hidden = true
  const store = options.store ?? new Map<string, string>()
  const env: PageEnv = { elements, store, navigatedTo: null, location: { href: server.url, hash: options.hash, pathname: '/' } }
  const location = env.location
  const locationProxy = {
    get href() { return location.href },
    set href(value: string) {
      location.href = value
      if (value !== server.url) env.navigatedTo = value
    },
    get hash() { return location.hash },
    set hash(value: string) { location.hash = value },
    get pathname() { return location.pathname },
    get origin() { return server.origin },
    get search() { return '' },
  }
  const sessionStorage = {
    getItem(key: string) { return store.has(key) ? store.get(key)! : null },
    setItem(key: string, value: string) { store.set(key, String(value)) },
    removeItem(key: string) { store.delete(key) },
  }
  const history = {
    replaceState(_state: unknown, _title: string, url?: string | null) {
      if (typeof url === 'string') {
        location.pathname = url.split('?')[0] || '/'
        location.hash = ''
      }
    },
  }
  const document = {
    readyState: 'complete',
    getElementById(id: string) { return elements.get(id) ?? null },
    createElement(tag: string) { return new FakeElement(tag) },
    addEventListener() { /* no-op: readyState complete means boot runs immediately */ },
  }
  const windowObject = { location: locationProxy, history, sessionStorage }
  const realFetch = globalThis.fetch
  const pageFetch = async (input: string, init: Record<string, any> = {}) => {
    const next = async (nextInput: string, nextInit: Record<string, any> = {}) => {
      const url = nextInput.startsWith('http') ? nextInput : `${server.origin}${nextInput}`
      const headers: Record<string, string> = { ...(nextInit.headers ?? {}) }
      if ((nextInit.method ?? 'GET') !== 'GET') headers.Origin = server.origin
      return realFetch(url, { ...nextInit, headers })
    }
    return options.fetchWrapper ? options.fetchWrapper(input, init, next) : next(input, init)
  }
  const sandbox: Record<string, unknown> = {
    window: windowObject,
    document,
    fetch: pageFetch,
    URLSearchParams,
    setTimeout,
    clearTimeout,
    console,
  }
  vm.runInNewContext(CONTROL_PAGE_JS, sandbox, { filename: 'control-app.js' })
  return env
}

async function until(check: () => boolean | Promise<boolean>, timeout = 3_000): Promise<void> {
  const deadline = Date.now() + timeout
  while (!(await check())) {
    if (Date.now() > deadline) throw new Error('condition timed out')
    await new Promise((done) => setTimeout(done, 10))
  }
}

function bootstrapCode(url: string): string {
  return new URLSearchParams(url.split('#')[1] ?? '').get('bootstrap') ?? ''
}

interface Harness {
  root: string
  manager: SpaceManager
  host: ReturnType<typeof createFakeHost>
  server: ControlServerHandle
  token: string
  close(): Promise<void>
}

async function makeHarness(failSpaceIds: string[] = []): Promise<Harness> {
  const root = await mkdtemp(join(tmpdir(), 'no996-control-page-'))
  const host = createFakeHost({ failSpaceIds })
  const manager = createSpaceManager({ rootDir: root, runtimeFactory: host.factory, idleTtlMs: 60_000 })
  const server = await createControlServer({ manager, port: 0 })
  const loginRes = await fetch(`${server.origin}/local/v1/control/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: server.origin },
    body: JSON.stringify({ code: bootstrapCode(server.bootstrapUrl) }),
  })
  const loginJson = await loginRes.json() as any
  const token = loginJson.value.accessToken as string
  return {
    root,
    manager,
    host,
    server,
    token,
    async close() {
      await server.close().catch(() => undefined)
      await manager.shutdown().catch(() => undefined)
      await rm(root, { recursive: true, force: true })
    },
  }
}

async function api(h: Harness, method: string, path: string, body?: unknown): Promise<any> {
  const res = await fetch(`${h.server.origin}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Origin: h.server.origin,
      Authorization: `Bearer ${h.token}`,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const json = await res.json() as any
  assert.equal(json.ok, true, JSON.stringify(json))
  return json
}

test('auto=1 first-run link exchanges the fragment code and navigates straight to the priority space', async () => {
  const h = await makeHarness()
  try {
    // 先建普通空间，再建 space-main：auto 仍应优先 space-main，而不是第一个 mounted。
    await api(h, 'POST', '/local/v1/spaces', { id: 'space-other', label: '其他空间' })
    await api(h, 'POST', '/local/v1/spaces', { id: 'space-main', label: '主空间' })
    const autoUrl = h.server.issueBootstrapUrl({ auto: true }).url
    const env = runPage(h.server, { hash: new URL(autoUrl).hash })
    await until(() => env.navigatedTo !== null)
    const target = new URL(env.navigatedTo!)
    assert.equal(target.protocol, 'http:')
    assert.equal(target.hostname, '127.0.0.1')
    assert.notEqual(target.port, String(h.server.port))
    const listed = await api(h, 'GET', '/local/v1/spaces')
    const mainView = listed.value.spaces.find((view: any) => view.summary.id === 'space-main')
    const otherView = listed.value.spaces.find((view: any) => view.summary.id === 'space-other')
    assert.equal(target.origin, mainView.instance.endpoint.origin)
    assert.equal(mainView.instance.running, true)
    assert.equal(otherView.instance.running, false, 'auto=1 only enters the selected default space')
    assert.equal(mainView.windows.length, 1)
    assert.equal(mainView.windows[0].status, 'active')
    // 授权在 fragment 已清除且 code 已消费；sessionStorage 保存控制面 token + windowId 供同标签页返回。
    assert.equal(env.location.href, env.navigatedTo)
    assert.equal(env.location.hash, '', 'bootstrap fragment was cleared before navigating away')
    assert.equal(env.location.pathname, '/')
    const stored = JSON.parse(env.store.get('no996.control.session.v1') ?? '{}')
    assert.equal(typeof stored.token, 'string')
    assert.equal(typeof stored.windowId, 'string')
    assert.equal(JSON.stringify(stored).includes(bootstrapCode(autoUrl)), false)
  } finally {
    await h.close()
  }
})

test('ordinary open shows the selection page without navigating; same-tab refresh restores via sessionStorage; a new tab re-enters loopback and opens the first mounted space', async () => {
  const h = await makeHarness()
  try {
    await api(h, 'POST', '/local/v1/spaces', { id: 'space-one', label: '一号空间' })
    await api(h, 'POST', '/local/v1/spaces', { id: 'space-two', label: '二号空间' })
    const normalUrl = h.server.issueBootstrapUrl().url
    const env = runPage(h.server, { hash: new URL(normalUrl).hash })
    await until(() => env.elements.get('workspace-ui')!.hidden === false && env.elements.get('spaces')!.children.length === 2)
    assert.equal(env.navigatedTo, null, 'ordinary open must not auto-navigate')
    assert.equal(env.elements.get('auth-error')!.hidden, true)
    assert.equal(env.elements.get('loading')!.hidden, true)
    assert.match(env.elements.get('window-info')!.textContent, /窗口 /)
    assert.ok(env.elements.get('spaces')!.children.some((card) => card.textContent.includes('一号空间')))
    const buttons = env.elements.get('spaces')!.children.flatMap((card) => card.children.flatMap((child) => child.children))
    assert.ok(buttons.some((node) => node.tagName === 'BUTTON' && node.textContent === '进入空间'))
    assert.ok(buttons.some((node) => node.tagName === 'BUTTON' && node.textContent === '仅启动'))
    assert.ok(buttons.some((node) => node.tagName === 'BUTTON' && node.textContent === '解除挂载'))
    const store = new Map(env.store)

    // 模拟同一标签页刷新/从官方 Host 后退回来：无 fragment，仅 sessionStorage 中的 token + windowId。
    const refreshed = runPage(h.server, { hash: '', store })
    await until(() => refreshed.elements.get('workspace-ui')!.hidden === false && refreshed.elements.get('spaces')!.children.length === 2)
    assert.equal(refreshed.navigatedTo, null)
    assert.equal(refreshed.elements.get('auth-error')!.hidden, true)
    assert.ok(refreshed.elements.get('window-info')!.textContent.includes('窗口 '))
    // 刷新沿用同一 windowId（不会每次刷新新建窗口绑定）。
    const windowsBefore = (await api(h, 'GET', '/local/v1/spaces')).value.spaces[0].windows.length
    assert.equal(windowsBefore, 0, 'no activation happened on ordinary open')

    // 新标签页/内嵌浏览器（无 sessionStorage、无 bootstrap）：同源回环重入并直达首个已挂载空间，
    // 不再要求用户寻找一次性启动链接。
    const anonymous = runPage(h.server, { hash: '' })
    await until(() => anonymous.navigatedTo !== null)
    assert.equal(anonymous.elements.get('auth-error')!.hidden, true)
    const target = new URL(anonymous.navigatedTo!)
    assert.notEqual(target.port, String(h.server.port))
    assert.ok(anonymous.store.get('no996.control.session.v1'))
  } finally {
    await h.close()
  }
})

test('bare control page without mounted spaces re-enters and shows the empty selection page', async () => {
  const h = await makeHarness()
  try {
    const env = runPage(h.server, { hash: '' })
    await until(() => env.elements.get('workspace-ui')!.hidden === false && env.elements.get('empty')!.hidden === false)
    assert.equal(env.navigatedTo, null)
    assert.equal(env.elements.get('auth-error')!.hidden, true)
    assert.match(env.elements.get('notice')!.textContent, /还没有已挂载的空间/)
  } finally {
    await h.close()
  }
})

test('auto=1 failure lands on the safe selection page and keeps the window registered for retry', async () => {
  const h = await makeHarness(['space-main'])
  try {
    await api(h, 'POST', '/local/v1/spaces', { id: 'space-main', label: '主空间' })
    const autoUrl = h.server.issueBootstrapUrl({ auto: true }).url
    const env = runPage(h.server, { hash: new URL(autoUrl).hash })
    await until(() => env.elements.get('notice')!.hidden === false)
    assert.equal(env.navigatedTo, null, 'failed start must not navigate anywhere')
    assert.equal(env.elements.get('workspace-ui')!.hidden, false)
    assert.equal(env.elements.get('auth-error')!.hidden, true)
    assert.equal(env.elements.get('notice')!.dataset.kind, 'error')
    assert.match(env.elements.get('notice')!.textContent, /安全选择页/)
    assert.match(env.elements.get('notice')!.textContent, /启动失败/)
    assert.equal(env.elements.get('notice')!.textContent.includes('secret'), false, 'private path is not shown')
    const listed = await api(h, 'GET', '/local/v1/spaces')
    const view = listed.value.spaces[0]
    assert.equal(view.instance.running, false)
    assert.equal(view.summary.lastError.code, 'SPACE_START_FAILED')
    // 失败后仍渲染空间卡片与可重试按钮。
    assert.equal(env.elements.get('spaces')!.children.length, 1)
    const buttons = env.elements.get('spaces')!.children[0].children.flatMap((child) => child.children)
    assert.ok(buttons.some((node) => node.tagName === 'BUTTON' && node.textContent === '进入空间'))
  } finally {
    await h.close()
  }
})

test('plugin policy panel renders five accessible checkboxes from summary, saves exact disabled ids, and keeps the draft/panel in place', async () => {
  const h = await makeHarness()
  try {
    await api(h, 'POST', '/local/v1/spaces', { id: 'space-main', label: '默认工作区' })
    await api(h, 'POST', '/local/v1/spaces', { id: 'space-other', label: '其他空间' })
    // 预设持久策略：页面初始勾选必须来自 summary.disabledPlugins，而不是写死全部启用。
    await api(h, 'POST', '/local/v1/spaces/space-other/plugin-policy', { disabledPlugins: ['no996-workbench-knowledge'] })
    const normalUrl = h.server.issueBootstrapUrl().url
    const env = runPage(h.server, { hash: new URL(normalUrl).hash })
    const container = env.elements.get('spaces')!
    await until(() => env.elements.get('workspace-ui')!.hidden === false && container.children.length === 2)
    assert.equal(env.navigatedTo, null, 'the policy flow stays on the control selection page')

    const toggleFor = (spaceId: string) => elementsByAttribute(container, 'data-plugin-policy-toggle', spaceId)[0]
    const panelFor = (spaceId: string) => elementsByAttribute(container, 'data-plugin-policy-panel', spaceId)[0]
    const checkboxFor = (spaceId: string, pluginId: string) =>
      elementsByAttribute(container, 'data-plugin-policy-checkbox', pluginId)
        .find((node) => node.attributes['data-plugin-policy-space'] === spaceId)!

    assert.equal(elementsByAttribute(container, 'data-plugin-policy-panel').length, 0, 'panels start collapsed')
    assert.equal(toggleFor('space-main').getAttribute('aria-expanded'), 'false')
    assert.equal(toggleFor('space-main').textContent, '插件策略')
    assert.equal(toggleFor('space-main').getAttribute('aria-controls'), 'plugin-policy-panel-space-main')
    assert.equal(elementsByAttribute(container, 'data-plugin-policy-checkbox').length, 0)

    toggleFor('space-main').click()
    const mainPanel = panelFor('space-main')
    assert.ok(mainPanel, 'toggle expands the policy panel')
    assert.equal(toggleFor('space-main').getAttribute('aria-expanded'), 'true')
    assert.equal(mainPanel.id, 'plugin-policy-panel-space-main')
    assert.equal(mainPanel.getAttribute('role'), 'group')
    const note = mainPanel.children.find((node) => node.className === 'policy-note')!
    assert.ok(note.textContent.includes('停用只影响此空间'))
    assert.ok(note.textContent.includes('记忆/团队预设官方 profile 将不再启用'))
    assert.ok(note.textContent.includes('运行中的空间需停止并重新进入后生效'))
    assert.ok(note.textContent.includes('不影响其他空间'))
    assert.ok(note.textContent.includes('不删数据'))

    const expectedPlugins = [
      'no996-workbench-brand',
      'no996-workbench-memory',
      'no996-workbench-knowledge',
      'no996-workbench-business',
      'no996-workbench-team-presets',
    ]
    const mainCheckboxes = elementsByAttribute(mainPanel, 'data-plugin-policy-checkbox')
    assert.deepEqual(mainCheckboxes.map((node) => node.attributes['data-plugin-policy-checkbox']), expectedPlugins)
    for (const checkbox of mainCheckboxes) {
      assert.equal(checkbox.tagName, 'INPUT')
      assert.equal(checkbox.type, 'checkbox')
      assert.equal(checkbox.checked, true, 'space-main starts with all five plugins enabled')
      assert.equal(checkbox.disabled, false)
      const label = mainPanel.children.flatMap((child) => child.children)
        .find((row) => row.children.includes(checkbox))
      assert.ok(label, 'checkbox is wrapped by an accessible label row')
      const text = label!.textContent
      const pluginId = checkbox.attributes['data-plugin-policy-checkbox']
      assert.ok(text.includes(pluginId), `label includes canonical id ${pluginId}`)
      if (pluginId === 'no996-workbench-brand') assert.ok(text.includes('不加班品牌/首页'))
      if (pluginId === 'no996-workbench-memory') assert.ok(text.includes('记忆'))
      if (pluginId === 'no996-workbench-knowledge') assert.ok(text.includes('知识库'))
      if (pluginId === 'no996-workbench-business') assert.ok(text.includes('业务域'))
      if (pluginId === 'no996-workbench-team-presets') assert.ok(text.includes('团队岗位预设'))
    }

    // 第二个空间使用独立的持久策略：知识库初始未勾选，其余勾选。
    toggleFor('space-other').click()
    const otherPanel = panelFor('space-other')!
    const otherCheckboxes = elementsByAttribute(otherPanel, 'data-plugin-policy-checkbox')
    assert.equal(otherCheckboxes.length, 5)
    assert.equal(checkboxFor('space-other', 'no996-workbench-knowledge').checked, false)
    assert.equal(checkboxFor('space-other', 'no996-workbench-brand').checked, true)
    // 主空间面板仍保持展开且未被另一空间影响。
    assert.equal(panelFor('space-main') !== undefined, true)
    assert.equal(checkboxFor('space-main', 'no996-workbench-knowledge').checked, true)

    // 取消勾选品牌与记忆后保存；未保存前服务端策略不变。
    toggleCheckbox(checkboxFor('space-main', 'no996-workbench-brand'), false)
    toggleCheckbox(checkboxFor('space-main', 'no996-workbench-memory'), false)
    const beforeSave = await api(h, 'GET', '/local/v1/spaces')
    assert.deepEqual(beforeSave.value.spaces.find((view: any) => view.summary.id === 'space-main').summary.disabledPlugins, [])

    elementsByAttribute(container, 'data-plugin-policy-save', 'space-main')[0].click()
    await until(() => elementsByAttribute(container, 'data-plugin-policy-message', 'space-main').length === 1)
    const message = elementsByAttribute(container, 'data-plugin-policy-message', 'space-main')[0]
    assert.equal(message.getAttribute('data-kind'), 'ok')
    assert.equal(message.getAttribute('role'), 'status')
    assert.equal(message.textContent, '停用已保存；下次启动生效。')
    assert.equal(env.elements.get('notice')!.dataset.kind, 'info')
    assert.equal(env.elements.get('notice')!.textContent, '停用已保存；下次启动生效。')
    assert.equal(env.navigatedTo, null)

    // 成功后本地 spaces/summary 更新，面板保持打开，已保存的勾选状态保持。
    const afterSave = await api(h, 'GET', '/local/v1/spaces')
    const mainView = afterSave.value.spaces.find((view: any) => view.summary.id === 'space-main')
    const otherView = afterSave.value.spaces.find((view: any) => view.summary.id === 'space-other')
    assert.deepEqual(mainView.summary.disabledPlugins, ['no996-workbench-brand', 'no996-workbench-memory'])
    assert.deepEqual(otherView.summary.disabledPlugins, ['no996-workbench-knowledge'])
    assert.equal(toggleFor('space-main').getAttribute('aria-expanded'), 'true')
    assert.ok(panelFor('space-main'), 'panel stays open after saving')
    assert.equal(checkboxFor('space-main', 'no996-workbench-brand').checked, false)
    assert.equal(checkboxFor('space-main', 'no996-workbench-memory').checked, false)
    assert.equal(checkboxFor('space-main', 'no996-workbench-knowledge').checked, true)
    assert.equal(checkboxFor('space-main', 'no996-workbench-business').checked, true)
    assert.equal(checkboxFor('space-main', 'no996-workbench-team-presets').checked, true)
    assert.equal(checkboxFor('space-other', 'no996-workbench-knowledge').checked, false)
    assert.ok(toggleFor('space-main').textContent.includes('已停用 2 项'))
    assert.equal(elementsByAttribute(container, 'data-plugin-policy-save', 'space-main')[0].disabled, false)

    // 全部重新启用时走“启用已保存”文案。
    toggleCheckbox(checkboxFor('space-main', 'no996-workbench-brand'), true)
    toggleCheckbox(checkboxFor('space-main', 'no996-workbench-memory'), true)
    elementsByAttribute(container, 'data-plugin-policy-save', 'space-main')[0].click()
    await until(() => {
      const node = elementsByAttribute(container, 'data-plugin-policy-message', 'space-main')[0]
      return node !== undefined && node.textContent === '启用已保存；下次启动生效。'
    })
    const restored = await api(h, 'GET', '/local/v1/spaces')
    assert.deepEqual(restored.value.spaces.find((view: any) => view.summary.id === 'space-main').summary.disabledPlugins, [])
    assert.equal(checkboxFor('space-main', 'no996-workbench-brand').checked, true)
    assert.equal(checkboxFor('space-main', 'no996-workbench-memory').checked, true)
  } finally {
    await h.close()
  }
})

test('plugin policy save disables controls while pending, surfaces the literal error on failure, and keeps unsaved selections for retry', async () => {
  const h = await makeHarness()
  try {
    await api(h, 'POST', '/local/v1/spaces', { id: 'space-main', label: '默认工作区' })
    const normalUrl = h.server.issueBootstrapUrl().url
    let hold = true
    let releasePending: (() => void) | null = null
    let policyCalls = 0
    const env = runPage(h.server, {
      hash: new URL(normalUrl).hash,
      fetchWrapper: async (input, init, next) => {
        if (input.includes('/plugin-policy')) {
          policyCalls += 1
          if (hold) await new Promise<void>((resolve) => { releasePending = resolve })
          if (policyCalls === 1) {
            return {
              status: 400,
              async json() {
                return { ok: false, error: { code: 'SPACE_INVALID_PLUGIN_POLICY', message: '合成策略错误：未知的自有插件 id。' } }
              },
            }
          }
        }
        return next(input, init)
      },
    })
    const container = env.elements.get('spaces')!
    await until(() => env.elements.get('workspace-ui')!.hidden === false && container.children.length === 1)
    elementsByAttribute(container, 'data-plugin-policy-toggle', 'space-main')[0].click()
    const checkboxFor = (pluginId: string) =>
      elementsByAttribute(container, 'data-plugin-policy-checkbox', pluginId)
        .find((node) => node.attributes['data-plugin-policy-space'] === 'space-main')!
    toggleCheckbox(checkboxFor('no996-workbench-brand'), false)
    elementsByAttribute(container, 'data-plugin-policy-save', 'space-main')[0].click()

    // 请求进行中：保存按钮禁用并显示保存中，复选框禁用，面板保持展开且勾选不变。
    await until(() => releasePending !== null)
    const pendingSave = elementsByAttribute(container, 'data-plugin-policy-save', 'space-main')[0]
    assert.equal(pendingSave.disabled, true)
    assert.equal(pendingSave.textContent, '正在保存…')
    assert.equal(checkboxFor('no996-workbench-brand').disabled, true)
    assert.equal(checkboxFor('no996-workbench-brand').checked, false)
    assert.equal(checkboxFor('no996-workbench-memory').checked, true)
    assert.ok(elementsByAttribute(container, 'data-plugin-policy-panel', 'space-main')[0])
    const releaseFirst = releasePending!
    releasePending = null
    releaseFirst()

    // 失败：既有 notice 显示服务端字面错误；本地消息为错误态；未保存勾选（brand 未勾选）不被重置。
    await until(() => elementsByAttribute(container, 'data-plugin-policy-message', 'space-main').length === 1)
    const failedMessage = elementsByAttribute(container, 'data-plugin-policy-message', 'space-main')[0]
    assert.equal(failedMessage.getAttribute('data-kind'), 'error')
    assert.equal(failedMessage.getAttribute('role'), 'alert')
    assert.ok(failedMessage.textContent.includes('保存失败：合成策略错误：未知的自有插件 id。'))
    assert.equal(env.elements.get('notice')!.dataset.kind, 'error')
    assert.equal(env.elements.get('notice')!.hidden, false)
    assert.equal(env.elements.get('notice')!.textContent, '合成策略错误：未知的自有插件 id。')
    assert.equal(checkboxFor('no996-workbench-brand').checked, false, 'unsaved checkbox choice survives a failed save')
    assert.equal(checkboxFor('no996-workbench-memory').checked, true)
    assert.equal(checkboxFor('no996-workbench-brand').disabled, false)
    const retrySave = elementsByAttribute(container, 'data-plugin-policy-save', 'space-main')[0]
    assert.equal(retrySave.disabled, false)
    assert.equal(retrySave.textContent, '保存插件策略')
    const unchanged = await api(h, 'GET', '/local/v1/spaces')
    assert.deepEqual(unchanged.value.spaces[0].summary.disabledPlugins, [])

    // 重试成功：使用失败后保留的草稿（仅 brand 停用），不退回旧摘要的全选。
    hold = false
    retrySave.click()
    await until(() => {
      const node = elementsByAttribute(container, 'data-plugin-policy-message', 'space-main')[0]
      return node !== undefined && node.getAttribute('data-kind') === 'ok'
    })
    assert.equal(policyCalls, 2)
    const savedNode = elementsByAttribute(container, 'data-plugin-policy-message', 'space-main')[0]
    assert.equal(savedNode.textContent, '停用已保存；下次启动生效。')
    const after = await api(h, 'GET', '/local/v1/spaces')
    assert.deepEqual(after.value.spaces[0].summary.disabledPlugins, ['no996-workbench-brand'])
    assert.equal(checkboxFor('no996-workbench-brand').checked, false)
    assert.equal(checkboxFor('no996-workbench-memory').checked, true)
    assert.ok(elementsByAttribute(container, 'data-plugin-policy-panel', 'space-main')[0], 'panel remains open after retry')
  } finally {
    await h.close()
  }
})
