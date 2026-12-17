/**
 * Stable local reference derivation and strict input sanitizers for the team
 * observation layer. Native identifiers are only ever hashed, never returned.
 */
import { createHash } from 'node:crypto'
import { TEAM_DEFAULT_ROOM_ID } from '../../shared/team-contract.ts'

const REF_LENGTH = 12
const MAX_NATIVE_ID = 200

function digest(tag: string, value: string): string {
  return createHash('sha256').update(`${tag}\u0000${value}`, 'utf8').digest('hex').slice(0, REF_LENGTH)
}

export function sessionRef(nativeSessionId: string): string {
  return `s-${digest('dsh-team-session:v1', nativeSessionId)}`
}

export function taskRef(rootNativeSessionId: string, taskId: string): string {
  return `t-${digest(`dsh-team-task:v1:${rootNativeSessionId}`, taskId)}`
}

export function activityRef(rootNativeSessionId: string, key: string): string {
  return `a-${digest(`dsh-team-activity:v1:${rootNativeSessionId}`, key)}`
}

export function callRef(rootNativeSessionId: string, sessionId: string, callId: string): string {
  return `c-${digest(`dsh-team-call:v1:${rootNativeSessionId}:${sessionId}`, callId)}`
}

export function messageRef(roomId: string, requestId: string): string {
  return `m-${digest(`dsh-team-message:v1:${roomId}`, requestId)}`
}

export function userActorRef(principalId: string): string {
  return `u-${digest('dsh-team-user:v1', principalId)}`
}

export function roomIdForConversation(conversationId: string | null): string {
  if (conversationId === null) return TEAM_DEFAULT_ROOM_ID
  return `room_${digest('dsh-team-room:v1', conversationId)}`
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** A native session/task identifier: non-empty, bounded, no control characters. */
export function safeNativeId(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  if (value.length === 0 || value.length > MAX_NATIVE_ID) return undefined
  if (/[\u0000-\u001f\u007f]/.test(value)) return undefined
  return value
}

/** Remove control characters (keeping newlines/tabs) and trim. */
export function stripControl(value: string): string {
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
}

export function truncateCodePoints(value: string, max: number): string {
  const points = [...value]
  return points.length <= max ? value : points.slice(0, max).join('')
}

/** Clean, bound and trim a user/native text field for projection. */
export function cleanText(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') return undefined
  const cleaned = truncateCodePoints(stripControl(value).trim(), max)
  return cleaned.length > 0 ? cleaned : undefined
}

/** Only a safe tool-name token may be projected; anything else becomes unknown. */
export function safeToolName(value: unknown): string {
  if (typeof value !== 'string') return 'unknown'
  const cleaned = value.replace(/[^A-Za-z0-9_.:/-]/g, '').slice(0, 120)
  return cleaned.length > 0 ? cleaned : 'unknown'
}

/** A hash of arbitrary text for idempotency comparison (never persisted raw). */
export function textHash(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}
