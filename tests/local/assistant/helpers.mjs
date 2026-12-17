export const IDS = {
  c1: '11111111-1111-4111-8111-111111111111',
  c2: '22222222-2222-4222-8222-222222222222',
  r1: '33333333-3333-4333-8333-333333333333',
  r2: '44444444-4444-4444-8444-444444444444',
  q1: '55555555-5555-4555-8555-555555555555',
  q2: '66666666-6666-4666-8666-666666666666',
  q3: '77777777-7777-4777-8777-777777777777',
  q4: '88888888-8888-4888-8888-888888888888',
}

export function deferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

export function flushMicrotasks(turns = 6) {
  let p = Promise.resolve()
  for (let i = 0; i < turns; i += 1) p = p.then(() => {})
  return p
}

export class FakeTimers {
  constructor() {
    this.now = 0
    this.nextId = 1
    this.tasks = new Map()
  }
  setTimeout = (callback, ms) => {
    const id = this.nextId++
    this.tasks.set(id, { at: this.now + ms, callback })
    return id
  }
  clearTimeout = (handle) => {
    this.tasks.delete(handle)
  }
  delaysScheduled() {
    return [...this.tasks.values()].map((task) => task.at - this.now).sort((a, b) => a - b)
  }
  async advance(ms) {
    const target = this.now + ms
    let guard = 0
    while (guard < 1000) {
      guard += 1
      let earliest = null
      for (const [id, task] of this.tasks) {
        if (task.at <= target && (earliest === null || task.at < earliest.task.at)) {
          earliest = { id, task }
        }
      }
      if (!earliest) break
      this.tasks.delete(earliest.id)
      this.now = earliest.task.at
      earliest.task.callback()
      await flushMicrotasks()
    }
    this.now = target
    await flushMicrotasks()
  }
}

export class FakeSocket {
  constructor(url) {
    this.url = url
    this.readyState = 0
    this.sent = []
    this.closed = []
    this.onopen = null
    this.onmessage = null
    this.onclose = null
    this.onerror = null
  }
  send(data) {
    this.sent.push(data)
  }
  close(code = 1000) {
    this.closed.push(code)
    this.readyState = 3
  }
  open() {
    this.readyState = 1
    this.onopen?.({})
  }
  message(data) {
    this.onmessage?.({ data: typeof data === 'string' ? data : data })
  }
  serverClose(code = 1006) {
    this.readyState = 3
    this.onclose?.({ code })
  }
  fail() {
    this.onerror?.({})
  }
}

export class FakeChannel {
  constructor(ids = IDS) {
    this.ids = ids
    this.ticketCalls = []
    this.ticketDeferred = []
    this.ticketBehavior = null
    this.sockets = []
    this.autoOpen = true
    this.eventsUrl = 'ws://127.0.0.1:4000/local/v1/events'
  }
  async createEventTicket(conversationId, signal) {
    this.ticketCalls.push({ conversationId, signal })
    if (this.ticketBehavior) return this.ticketBehavior(conversationId, signal, this.ticketCalls.length)
    return { ticket: `ticket-${this.ticketCalls.length}-abcdefghijklmnop`, expiresAt: new Date(Date.now() + 15000).toISOString() }
  }
  getEventsUrl() {
    return this.eventsUrl
  }
  openWebSocket(url) {
    const socket = new FakeSocket(url)
    this.sockets.push(socket)
    if (this.autoOpen) {
      queueMicrotask(() => {
        if (!socket.closed.length) socket.open()
      })
    }
    return socket
  }
}

export function makeStatus(overrides = {}) {
  return {
    state: 'ready',
    provider: 'openai-codex',
    model: 'gpt-5.3-codex',
    streamMode: 'live',
    currentConversationId: null,
    error: null,
    ...overrides,
  }
}

export function makeSnapshot(conversationId, overrides = {}) {
  return {
    conversationId,
    lastSeq: 0,
    truncated: false,
    latestRun: null,
    messages: [],
    error: null,
    ...overrides,
  }
}

export function makeReceipt(overrides = {}) {
  return {
    conversationId: IDS.c1,
    requestId: IDS.q1,
    runId: IDS.r1,
    state: 'accepted',
    ...overrides,
  }
}

export function frame(type, seq, overrides = {}) {
  const base = {
    conversationId: IDS.c1,
    runId: IDS.r1,
    requestId: IDS.q1,
    seq,
    type,
    ...overrides,
  }
  return base
}

export function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async text() {
      return body === undefined ? '' : JSON.stringify(body)
    },
  }
}
