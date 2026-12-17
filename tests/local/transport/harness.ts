import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { request as httpRequest } from 'node:http'
import type { ClientRequest, IncomingHttpHeaders, IncomingMessage } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import type { TestContext } from 'node:test'
import WebSocket from 'ws'
import {
  createLocalServer,
} from '../../../server/local/http.ts'
import type { LocalServer, LocalServerOptions } from '../../../server/local/http.ts'
import type { EventFrame, ResyncFrame } from '../../../shared/workbench-contract.ts'
import { createFakeWorkbench } from './fake-workbench.ts'
import type { FakeWorkbench } from './fake-workbench.ts'

export const DEFAULT_INDEX_HTML = [
  '<!doctype html>',
  '<html lang="zh-CN">',
  '<head><meta charset="utf-8"><title>Local test workbench</title>',
  '<link rel="stylesheet" href="/workbench/assets/app.css"></head>',
  '<body><div id="root"></div>',
  '<script type="module" src="/workbench/assets/app.js"></script></body>',
  '</html>',
].join('\n')

export const DEFAULT_FILES: Record<string, string> = {
  'index.html': DEFAULT_INDEX_HTML,
  'assets/app.js': "console.log('local workbench fixture')\n",
  'assets/app.css': 'body { color: #111; }\n',
}

export async function writeFiles(root: string, files: Record<string, string | Buffer>): Promise<void> {
  for (const [relativePath, contents] of Object.entries(files)) {
    const target = join(root, relativePath)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, contents)
  }
}

export interface TransportSetup {
  server: LocalServer
  workbench: FakeWorkbench
  tempRoot: string
  staticDir: string
}

export interface SetupOverrides extends Partial<Omit<LocalServerOptions, 'workbench' | 'staticDir'>> {
  workbench?: FakeWorkbench
  files?: Record<string, string | Buffer>
  /** Extra files written beside (outside) staticDir for traversal tests. */
  siblingFiles?: Record<string, string | Buffer>
}

/**
 * Creates a temp build dir (with a minimal index + assets), starts a real
 * loopback server with a fake WorkbenchPort and registers cleanup.
 */
export async function setupServer(t: TestContext, overrides: SetupOverrides = {}): Promise<TransportSetup> {
  const { files, siblingFiles, workbench: providedWorkbench, ...serverOptions } = overrides
  const tempRoot = await mkdtemp(join(tmpdir(), 'no996-d03-'))
  const staticDir = join(tempRoot, 'build')
  await mkdir(staticDir, { recursive: true })
  await writeFiles(staticDir, files ?? DEFAULT_FILES)
  if (siblingFiles) await writeFiles(tempRoot, siblingFiles)

  const workbench = providedWorkbench ?? createFakeWorkbench()
  const server = await createLocalServer({ workbench, staticDir, port: 0, ...serverOptions })
  t.after(async () => {
    try {
      await server.close()
    } catch {
      // best effort cleanup
    }
    await rm(tempRoot, { recursive: true, force: true }).catch(() => {})
  })
  return { server, workbench, tempRoot, staticDir }
}

export interface HttpResult {
  status: number
  headers: IncomingHttpHeaders
  body: string
  json: unknown
}

export interface CallSpec {
  method?: string
  path: string
  host?: string
  /** undefined = no Origin header, null = explicitly no Origin, string = that value */
  origin?: string | null
  token?: string | null
  headers?: Record<string, string>
  /** When present, serialized as JSON and Content-Type defaults to application/json. */
  json?: unknown
  /** Raw body (used for invalid JSON, oversized bodies, etc.). */
  body?: string | Buffer
}

function normalizeHeaders(headers: Record<string, string>): Record<string, string> {
  const result: Record<string, string> = {}
  for (const [name, value] of Object.entries(headers)) result[name.toLowerCase()] = value
  return result
}

export function call(baseUrl: string, spec: CallSpec): Promise<HttpResult> {
  return new Promise((resolveCall, rejectCall) => {
    const headers = normalizeHeaders(spec.headers ?? {})
    if (spec.host !== undefined) headers.host = spec.host
    if (spec.origin !== undefined && spec.origin !== null) headers.origin = spec.origin
    if (spec.token !== undefined && spec.token !== null) headers.authorization = `Bearer ${spec.token}`
    let body: Buffer | undefined
    if ('json' in spec) {
      body = Buffer.from(JSON.stringify(spec.json), 'utf8')
      if (headers['content-type'] === undefined) headers['content-type'] = 'application/json'
    } else if (spec.body !== undefined) {
      body = Buffer.isBuffer(spec.body) ? spec.body : Buffer.from(spec.body, 'utf8')
    }
    if (
      body !== undefined &&
      headers['content-length'] === undefined &&
      headers['transfer-encoding'] === undefined
    ) {
      headers['content-length'] = String(body.byteLength)
    }
    const target = new URL(spec.path, baseUrl)
    const req = httpRequest(
      target,
      { method: spec.method ?? 'GET', headers, agent: false },
      (res) => {
        const chunks: Buffer[] = []
        res.on('data', (chunk: Buffer) => chunks.push(chunk))
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8')
          let json: unknown = undefined
          try {
            json = JSON.parse(text)
          } catch {
            // not JSON
          }
          resolveCall({ status: res.statusCode ?? 0, headers: res.headers, body: text, json })
        })
        res.on('error', rejectCall)
      },
    )
    req.on('error', rejectCall)
    if (body !== undefined) req.write(body)
    req.end()
  })
}

export interface PartialRequest {
  req: ClientRequest
  response: Promise<HttpResult>
}

/**
 * Sends only headers (with a Content-Length or chunked framing) and leaves the
 * body unfinished. Used to prove auth/Origin/Host checks run before the body
 * is read and that body read timeouts are enforced.
 */
export function startPartialRequest(baseUrl: string, spec: CallSpec): PartialRequest {
  const headers = normalizeHeaders(spec.headers ?? {})
  if (spec.host !== undefined) headers.host = spec.host
  if (spec.origin !== undefined && spec.origin !== null) headers.origin = spec.origin
  if (spec.token !== undefined && spec.token !== null) headers.authorization = `Bearer ${spec.token}`
  if (headers['content-type'] === undefined) headers['content-type'] = 'application/json'
  if (headers['content-length'] === undefined && headers['transfer-encoding'] === undefined) {
    headers['content-length'] = '100'
  }
  const target = new URL(spec.path, baseUrl)
  const req = httpRequest(target, { method: spec.method ?? 'POST', headers, agent: false })
  req.on('error', () => {
    // The server may close the connection after a 401/403/408; tests assert the response.
  })
  const response = new Promise<HttpResult>((resolveCall, rejectCall) => {
    req.on('response', (res: IncomingMessage) => {
      const chunks: Buffer[] = []
      res.on('data', (chunk: Buffer) => chunks.push(chunk))
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8')
        let json: unknown = undefined
        try {
          json = JSON.parse(text)
        } catch {
          // not JSON
        }
        resolveCall({ status: res.statusCode ?? 0, headers: res.headers, body: text, json })
      })
      res.on('error', rejectCall)
    })
    req.on('error', rejectCall)
  })
  req.flushHeaders()
  return { req, response }
}

export async function waitFor(predicate: () => boolean, timeoutMs = 3_000, label = 'condition'): Promise<void> {
  const deadline = Date.now() + timeoutMs
  while (!predicate()) {
    if (Date.now() >= deadline) throw new Error(`timed out waiting for ${label}`)
    await delay(5)
  }
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolveDelay) => setTimeout(resolveDelay, ms))
}

const cachedTokens = new WeakMap<LocalServer, string>()

/**
 * Exchanges the server's bootstrap code for a bearer token. With no explicit
 * code the token is cached per server so several helpers can share the single
 * one-time bootstrap exchange. Passing a code performs a fresh exchange.
 */
export async function bootstrapToken(server: LocalServer, code?: string): Promise<string> {
  if (code === undefined) {
    const cached = cachedTokens.get(server)
    if (cached !== undefined) return cached
  }
  const actualCode = code ?? server.bootstrapCode
  const result = await call(server.origin, {
    method: 'POST',
    path: '/local/v1/bootstrap',
    origin: server.origin,
    json: { code: actualCode },
  })
  if (result.status !== 200) throw new Error(`bootstrap failed: ${result.status} ${result.body}`)
  const token = (result.json as { accessToken: string }).accessToken
  if (code === undefined) cachedTokens.set(server, token)
  return token
}

export async function issueTicket(
  server: LocalServer,
  token: string,
  conversationId: string,
): Promise<{ ticket: string; expiresAt: string }> {
  const result = await call(server.origin, {
    method: 'POST',
    path: '/local/v1/events-ticket',
    origin: server.origin,
    token,
    json: { conversationId },
  })
  if (result.status !== 200) throw new Error(`events-ticket failed: ${result.status} ${result.body}`)
  return result.json as { ticket: string; expiresAt: string }
}

export interface WsClosed {
  code: number
  reason: string
}

export interface WsSession {
  ws: WebSocket
  messages: Array<EventFrame | ResyncFrame | unknown>
  errors: Error[]
  opened: Promise<boolean>
  rejection: Promise<{ status: number; body: string } | null>
  closed: Promise<WsClosed>
  sendJson(value: unknown): void
  sendRaw(data: string | Buffer, binary?: boolean): void
  waitForMessages(count: number, timeoutMs?: number): Promise<void>
  waitForClose(timeoutMs?: number): Promise<WsClosed>
  terminate(): void
}

export interface OpenEventsOptions {
  origin?: string | null
  path?: string
  headers?: Record<string, string>
}

/** Opens a real WebSocket connection to /local/v1/events and records everything. */
export function openEvents(server: LocalServer, options: OpenEventsOptions = {}): WsSession {
  const headers: Record<string, string> = { ...(options.headers ?? {}) }
  const hasOriginHeader = Object.keys(headers).some((name) => name.toLowerCase() === 'origin')
  if (!hasOriginHeader && options.origin !== null) {
    headers.origin = options.origin ?? server.origin
  }
  const url = `${server.origin.replace(/^http/i, 'ws')}${options.path ?? '/local/v1/events'}`
  const ws = new WebSocket(url, {
    headers,
    perMessageDeflate: false,
    handshakeTimeout: 3_000,
    followRedirects: false,
  })
  const messages: Array<EventFrame | ResyncFrame | unknown> = []
  const errors: Error[] = []
  let resolveOpened: (value: boolean) => void = () => {}
  let resolveRejection: (value: { status: number; body: string } | null) => void = () => {}
  let resolveClosed: (value: WsClosed) => void = () => {}
  let openedSettled = false
  const opened = new Promise<boolean>((resolve) => {
    resolveOpened = resolve
  })
  const rejection = new Promise<{ status: number; body: string } | null>((resolve) => {
    resolveRejection = resolve
  })
  const closed = new Promise<WsClosed>((resolve) => {
    resolveClosed = resolve
  })

  ws.on('open', () => {
    if (!openedSettled) {
      openedSettled = true
      resolveOpened(true)
      resolveRejection(null)
    }
  })
  ws.on('message', (data: Buffer | ArrayBuffer | Buffer[]) => {
    const text = Array.isArray(data) ? Buffer.concat(data).toString('utf8') : Buffer.from(data as Buffer).toString('utf8')
    try {
      messages.push(JSON.parse(text))
    } catch {
      messages.push(text)
    }
  })
  ws.on('unexpected-response', (req, res) => {
    const chunks: Buffer[] = []
    res.on('data', (chunk: Buffer) => chunks.push(chunk))
    res.on('end', () => {
      if (!openedSettled) {
        openedSettled = true
        resolveOpened(false)
        resolveRejection({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString('utf8') })
      }
      try {
        req.destroy()
      } catch {
        // already gone
      }
    })
    res.on('error', () => {})
  })
  ws.on('error', (error: Error) => {
    errors.push(error)
  })
  ws.on('close', (code: number, reason: Buffer) => {
    if (!openedSettled) {
      openedSettled = true
      resolveOpened(false)
      resolveRejection(null)
    }
    resolveClosed({ code, reason: reason.toString('utf8') })
  })

  return {
    ws,
    messages,
    errors,
    opened,
    rejection,
    closed,
    sendJson(value: unknown) {
      ws.send(JSON.stringify(value))
    },
    sendRaw(data: string | Buffer, binary = false) {
      ws.send(data, { binary })
    },
    async waitForMessages(count: number, timeoutMs = 3_000) {
      await waitFor(() => messages.length >= count, timeoutMs, `${count} WS messages (got ${messages.length})`)
    },
    waitForClose(timeoutMs = 3_000) {
      return Promise.race([
        closed,
        delay(timeoutMs).then(() => {
          throw new Error('timed out waiting for WebSocket close')
        }),
      ])
    },
    terminate() {
      ws.terminate()
    },
  }
}

export function makeEvent(
  conversationId: string,
  runId: string,
  requestId: string,
  seq: number,
  type: 'started' | 'textDelta' | 'completed' | 'replace',
  text: string,
): EventFrame {
  return { conversationId, runId, requestId, seq, type, text } as EventFrame
}

export function makeSnapshot(conversationId: string, overrides: Record<string, unknown> = {}) {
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
