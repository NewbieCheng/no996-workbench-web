/**
 * Test-side impersonation of the loopback plugin client. It speaks the same
 * JSON-lines protocol as plugins/assistant-stream/index.js so the bridge and
 * RuntimePort integration can be exercised without loading a real DSH runtime.
 */
import { connect, type Socket } from 'node:net'

export const STREAM_URL_ENV = 'WORKBENCH_ASSISTANT_STREAM_URL'
export const STREAM_TOKEN_ENV = 'WORKBENCH_ASSISTANT_STREAM_TOKEN'

export interface StreamTarget {
  url: string
  token: string
}

export function readStreamTarget(options: unknown): StreamTarget {
  const env = (options as { env?: Record<string, unknown> } | undefined)?.env
  const url = env?.[STREAM_URL_ENV]
  const token = env?.[STREAM_TOKEN_ENV]
  if (typeof url !== 'string' || typeof token !== 'string' || url.length === 0 || token.length === 0) {
    throw new Error('harness options do not contain a stream bridge target')
  }
  return { url, token }
}

export function parseStreamTarget(url: string): { host: string; port: number } {
  const parsed = new URL(url)
  if (parsed.protocol !== 'tcp:') throw new Error('unsupported stream URL protocol')
  if (parsed.hostname !== '127.0.0.1' && parsed.hostname !== '::1' && parsed.hostname !== 'localhost') {
    throw new Error('stream URL must be loopback')
  }
  const port = Number(parsed.port)
  if (!Number.isInteger(port) || port <= 0 || port > 65535) throw new Error('invalid stream port')
  return { host: parsed.hostname === 'localhost' ? '127.0.0.1' : parsed.hostname, port }
}

export interface AttemptFields {
  attemptId?: string
  revision?: number
}

export class FakePluginClient {
  readonly socket: Socket
  closed = false
  private closing?: Promise<void>

  private constructor(target: StreamTarget) {
    const { host, port } = parseStreamTarget(target.url)
    this.socket = connect({ host, port })
    this.socket.setNoDelay(true)
    this.socket.on('close', () => {
      this.closed = true
    })
    this.socket.on('error', () => {
      this.closed = true
    })
    this.target = target
  }

  private readonly target: StreamTarget

  static async connect(target: StreamTarget): Promise<FakePluginClient> {
    const client = new FakePluginClient(target)
    await new Promise<void>((resolve, reject) => {
      client.socket.once('connect', () => resolve())
      client.socket.once('error', reject)
    })
    client.send({ v: 1, type: 'hello', token: target.token })
    return client
  }

  static async connectToHarness(options: unknown): Promise<FakePluginClient> {
    return await FakePluginClient.connect(readStreamTarget(options))
  }

  send(message: unknown): void {
    this.sendRawLine(JSON.stringify(message))
  }

  sendRawLine(line: string): void {
    if (this.closed || this.socket.destroyed) return
    this.socket.write(`${line}\n`)
  }

  start(
    sessionId: string,
    agentId: string,
    fields: AttemptFields & { turn?: number; step?: number } = {},
  ): void {
    this.send({
      v: 1,
      type: 'start',
      sessionId,
      agentId,
      attemptId: fields.attemptId ?? 'attempt-1',
      revision: fields.revision ?? 1,
      turn: fields.turn ?? 0,
      step: fields.step ?? 0,
    })
  }

  chunk(
    sessionId: string,
    agentId: string,
    fields: AttemptFields & { index: number; text: string },
  ): void {
    this.send({
      v: 1,
      type: 'chunk',
      sessionId,
      agentId,
      attemptId: fields.attemptId ?? 'attempt-1',
      revision: fields.revision ?? 1,
      index: fields.index,
      text: fields.text,
    })
  }

  end(
    sessionId: string,
    agentId: string,
    fields: AttemptFields & {
      index: number
      outcome:
        | { kind: 'abandoned' }
        | { kind: 'committed'; eventType: 'assistant/message' | 'assistant/attempt' }
    },
  ): void {
    this.send({
      v: 1,
      type: 'end',
      sessionId,
      agentId,
      attemptId: fields.attemptId ?? 'attempt-1',
      revision: fields.revision ?? 1,
      index: fields.index,
      outcome: fields.outcome,
    })
  }

  async waitClosed(timeoutMs = 3000): Promise<void> {
    if (this.closed) return
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        cleanup()
        reject(new Error('timed out waiting for plugin socket close'))
      }, timeoutMs)
      const onClose = (): void => {
        cleanup()
        resolve()
      }
      const cleanup = (): void => {
        clearTimeout(timer)
        this.socket.off('close', onClose)
      }
      this.socket.once('close', onClose)
      if (this.closed) {
        cleanup()
        resolve()
      }
    })
  }

  close(): Promise<void> {
    if (this.closing !== undefined) return this.closing
    this.closing = (async () => {
      if (this.closed || this.socket.destroyed) return
      const done = new Promise<void>((resolve) => {
        this.socket.once('close', () => resolve())
      })
      this.socket.destroy()
      await done
    })()
    return this.closing
  }
}

export async function waitFor(
  predicate: () => boolean | Promise<boolean>,
  timeoutMs = 3000,
  label = 'condition',
): Promise<void> {
  const deadline = Date.now() + timeoutMs
  for (;;) {
    if (await predicate()) return
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${label}`)
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
}
