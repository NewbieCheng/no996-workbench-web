/**
 * 测试用 fake 官方 Host 运行时与 fake 入口签发器（不启动真实 DSH、不用真实浏览器 Cookie）。
 */
import type {
  ControlEntryGrant,
  SpaceEntryLauncher,
  SpaceEntryRequest,
  SpaceInstance,
  SpaceRuntimeFactory,
  SpaceStartRequest,
} from '../../../shared/space-contract.ts'

export interface FakeHostCounts {
  starts: number
  closes: number
  aborted: number
  startsBySpace: Record<string, number>
  closesBySpace: Record<string, number>
  hostsBySpace: Record<string, string[]>
  requests: SpaceStartRequest[]
}

export interface FakeHostOptions {
  readonly failSpaceIds?: Iterable<string>
  readonly startDelayMs?: number
  readonly gate?: () => Promise<void>
  readonly portBase?: number
}

export interface FakeHost {
  readonly factory: SpaceRuntimeFactory
  readonly counts: FakeHostCounts
}

export function createFakeHost(options: FakeHostOptions = {}): FakeHost {
  const failSpaceIds = new Set(options.failSpaceIds ?? [])
  const counts: FakeHostCounts = {
    starts: 0,
    closes: 0,
    aborted: 0,
    startsBySpace: {},
    closesBySpace: {},
    hostsBySpace: {},
    requests: [],
  }
  let nextPort = options.portBase ?? 43100
  const factory: SpaceRuntimeFactory = {
    async start(request) {
      counts.starts += 1
      counts.requests.push(request)
      counts.startsBySpace[request.spaceId] = (counts.startsBySpace[request.spaceId] ?? 0) + 1
      request.signal.addEventListener('abort', () => { counts.aborted += 1 })
      if (options.startDelayMs !== undefined) await new Promise((done) => setTimeout(done, options.startDelayMs))
      if (options.gate !== undefined) await options.gate()
      if (failSpaceIds.has(request.spaceId)) throw new Error('fake-host: start failed /private/secret/path')
      const host = request.loopbackHost ?? '127.0.0.1'
      const port = nextPort
      nextPort += 1
      const origin = `http://${host}:${port}`
      counts.hostsBySpace[request.spaceId] = [...(counts.hostsBySpace[request.spaceId] ?? []), host]
      let closed = false
      const instance: SpaceInstance = {
        endpoint: { host, port, origin },
        pid: 20000 + counts.starts,
        startedAt: new Date().toISOString(),
        async close() {
          if (closed) return
          closed = true
          counts.closes += 1
          counts.closesBySpace[request.spaceId] = (counts.closesBySpace[request.spaceId] ?? 0) + 1
        },
        issueEntry(context) {
          return {
            url: `${origin}/?token=instance-secret-${request.spaceId}-${context.windowId}-${context.epoch}`,
            expiresAt: null,
          }
        },
      }
      return instance
    },
  }
  return { factory, counts }
}

export interface FakeLauncher {
  readonly launcher: SpaceEntryLauncher
  readonly requests: SpaceEntryRequest[]
}

/** 可选注入 launcher；入口 token 放在 fragment，并故意带有可用于防泄露断言的标记。 */
export function createFakeLauncher(overrides?: {
  readonly makeUrl?: (request: SpaceEntryRequest) => string
}): FakeLauncher {
  const requests: SpaceEntryRequest[] = []
  const launcher: SpaceEntryLauncher = {
    issueEntry(request) {
      requests.push(request)
      const url = overrides?.makeUrl?.(request)
        ?? `${request.endpoint.origin}/#bootstrap=launcher-secret-${request.spaceId}-${request.windowId}-${request.epoch}`
      const grant: ControlEntryGrant = { url, expiresAt: new Date(Date.now() + 60_000).toISOString() }
      return grant
    },
  }
  return { launcher, requests }
}
