/**
 * Pure identity helpers for the V2 workbench scope.
 *
 * A business space (one official Host + one writable DSH_HOME), a native
 * Workspace (session grouping + folders) and a business project are three
 * different identities. This module only validates and joins already verified
 * values; it never reads storage, guesses a default project or grants access.
 */

export interface VerifiedSpaceIdentity {
  readonly spaceId: string
  readonly label: string
  readonly hostOrigin: string
}

export interface NativeWorkspaceIdentity {
  readonly workspaceId: string
  readonly title: string
}

export interface BusinessProjectIdentity {
  readonly projectId: string
  readonly name: string
}

export interface ScopeIdentity {
  readonly verified: boolean
  readonly space: VerifiedSpaceIdentity | null
  readonly nativeWorkspace: NativeWorkspaceIdentity | null
  readonly project: BusinessProjectIdentity | null
  readonly labels: {
    readonly space: string
    readonly nativeWorkspace: string
    readonly project: string
  }
  readonly writable: boolean
  readonly reason: string | null
}

const MAX_ID_LENGTH = 160
const MAX_LABEL_LENGTH = 80

function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (text.length === 0 || text.length > max) return null
  return text
}

function cleanId(value: unknown): string | null {
  const text = cleanText(value, MAX_ID_LENGTH)
  return text !== null && !/[\u0000-\u001f\u007f]/.test(text) ? text : null
}

/**
 * Only loopback HTTP(S) origins are accepted as a real workbench Host. A
 * control-plane URL or a user-supplied link is not a Host identity.
 */
export function parseLoopbackOrigin(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 240) return null
  try {
    const url = new URL(raw)
    if ((url.protocol !== 'http:' && url.protocol !== 'https:')
      || url.username !== '' || url.password !== ''
      || url.pathname !== '/' || url.search !== '' || url.hash !== '') return null
    const host = url.hostname.toLowerCase()
    const loopback = host === 'localhost' || host === '::1' || host === '[::1]'
      || /^127(?:\.\d{1,3}){3}$/.test(host)
    if (!loopback) return null
    return url.origin
  } catch {
    return null
  }
}

export function resolveScopeIdentity(input: {
  readonly space?: { readonly spaceId?: unknown; readonly label?: unknown } | null
  readonly hostOrigin?: unknown
  readonly nativeWorkspace?: { readonly workspaceId?: unknown; readonly title?: unknown } | null
  readonly project?: { readonly projectId?: unknown; readonly name?: unknown } | null
}): ScopeIdentity {
  const hostOrigin = parseLoopbackOrigin(input.hostOrigin)
  const spaceId = cleanId(input.space?.spaceId)
  const verified = hostOrigin !== null && spaceId !== null
  const space = verified
    ? {
        spaceId,
        label: cleanText(input.space?.label, 60) ?? spaceId,
        hostOrigin,
      }
    : null
  const workspaceId = verified ? cleanId(input.nativeWorkspace?.workspaceId) : null
  const nativeWorkspace = workspaceId === null
    ? null
    : { workspaceId, title: cleanText(input.nativeWorkspace?.title, MAX_LABEL_LENGTH) ?? workspaceId }
  const projectId = verified ? cleanId(input.project?.projectId) : null
  const project = projectId === null
    ? null
    : { projectId, name: cleanText(input.project?.name, MAX_LABEL_LENGTH) ?? projectId }
  return {
    verified,
    space,
    nativeWorkspace,
    project,
    labels: {
      space: space?.label ?? '空间未核验',
      nativeWorkspace: nativeWorkspace?.title ?? '未选文件工作区',
      project: project?.name ?? '未选项目',
    },
    writable: verified,
    reason: verified ? null : '当前 Host 或空间标识尚未通过核验，已停止写入与自动连接',
  }
}

export interface ScopeIdentityCandidate {
  readonly space?: { readonly spaceId?: unknown; readonly label?: unknown } | null
  readonly nativeWorkspace?: { readonly workspaceId?: unknown; readonly title?: unknown } | null
  readonly project?: { readonly projectId?: unknown; readonly name?: unknown } | null
}

/**
 * Per-window response gate. Every navigation/reconnect begins a new epoch;
 * only the latest epoch for the verified Host origin may commit. A late
 * response from the previous space therefore cannot attach a lead or project
 * to the current one.
 */
export class ScopeIdentityGate {
  private readonly hostOrigin: string | null
  private epoch = 0
  private current: ScopeIdentity | null = null

  constructor(hostOrigin: unknown) {
    this.hostOrigin = parseLoopbackOrigin(hostOrigin)
  }

  begin(): number {
    this.epoch += 1
    this.current = null
    return this.epoch
  }

  invalidate(): void {
    this.epoch += 1
    this.current = null
  }

  commit(epoch: number, candidate: ScopeIdentityCandidate): ScopeIdentity | null {
    if (epoch !== this.epoch || this.hostOrigin === null) return null
    const identity = resolveScopeIdentity({ ...candidate, hostOrigin: this.hostOrigin })
    if (!identity.verified) {
      this.current = identity
      return identity
    }
    this.current = identity
    return identity
  }

  snapshot(): ScopeIdentity | null {
    return this.current
  }

  get activeEpoch(): number {
    return this.epoch
  }
}
