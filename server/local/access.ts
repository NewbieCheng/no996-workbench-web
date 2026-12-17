import { createHash, randomBytes } from 'node:crypto'

/**
 * In-memory local access material for one local server instance.
 *
 * - bootstrap codes: single use, short lived, exchanged for an access token
 * - access tokens: sent as `Authorization: Bearer <token>` for /local/v1 HTTP
 * - event tickets: single use, short lived, bound to one conversation + instance
 *
 * Nothing here is persisted. Restarting the server (or calling revokeAll)
 * invalidates every bootstrap code, access token and event ticket.
 */

export const DEFAULT_BOOTSTRAP_TTL_MS = 60_000
export const DEFAULT_ACCESS_TTL_MS = 8 * 60 * 60 * 1000
export const DEFAULT_EVENT_TICKET_TTL_MS = 15_000

export interface LocalAccessOptions {
  /** Injectable clock in milliseconds, mainly for tests. */
  now?: () => number
  bootstrapTtlMs?: number
  accessTtlMs?: number
  ticketTtlMs?: number
}

export interface BootstrapGrant {
  code: string
  /** ISO-8601 UTC timestamp. */
  expiresAt: string
  expiresAtMs: number
}

export interface AccessGrant {
  accessToken: string
  /** ISO-8601 UTC timestamp. */
  expiresAt: string
}

export interface EventTicketGrant {
  ticket: string
  conversationId: string
  /** ISO-8601 UTC timestamp. */
  expiresAt: string
}

export interface LocalAccess {
  issueBootstrapCode(options?: { ttlMs?: number; code?: string }): BootstrapGrant
  exchangeBootstrapCode(code: unknown): AccessGrant | null
  verifyAccessToken(token: unknown): boolean
  issueEventTicket(conversationId: string): EventTicketGrant
  consumeEventTicket(ticket: unknown, conversationId: unknown): boolean
  revokeAll(): void
}

function positiveInteger(value: number | undefined, fallback: number, name: string): number {
  if (value === undefined) return fallback
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new TypeError(`${name} must be a positive integer`)
  }
  return value
}

function hashSecret(secret: string): string {
  return createHash('sha256').update(secret, 'utf8').digest('base64url')
}

function randomSecret(): string {
  // 32 random bytes -> 43 base64url characters.
  return randomBytes(32).toString('base64url')
}

function iso(ms: number): string {
  return new Date(ms).toISOString()
}

function assertCodeShape(code: string): void {
  if (typeof code !== 'string' || code.length < 16 || code.length > 500) {
    throw new TypeError('bootstrap code must be a string of 16 to 500 characters')
  }
}

export function createLocalAccess(options: LocalAccessOptions = {}): LocalAccess {
  const now = options.now ?? Date.now
  const bootstrapTtlMs = positiveInteger(options.bootstrapTtlMs, DEFAULT_BOOTSTRAP_TTL_MS, 'bootstrapTtlMs')
  const accessTtlMs = positiveInteger(options.accessTtlMs, DEFAULT_ACCESS_TTL_MS, 'accessTtlMs')
  const ticketTtlMs = positiveInteger(options.ticketTtlMs, DEFAULT_EVENT_TICKET_TTL_MS, 'ticketTtlMs')

  // Values are keyed by SHA-256 digests so raw secrets are never used as map keys.
  const bootstrapCodes = new Map<string, { expiresAtMs: number }>()
  const accessTokens = new Map<string, { expiresAtMs: number }>()
  const eventTickets = new Map<string, { conversationId: string; expiresAtMs: number }>()

  function prune(): void {
    const current = now()
    for (const [key, entry] of bootstrapCodes) {
      if (current >= entry.expiresAtMs) bootstrapCodes.delete(key)
    }
    for (const [key, entry] of accessTokens) {
      if (current >= entry.expiresAtMs) accessTokens.delete(key)
    }
    for (const [key, entry] of eventTickets) {
      if (current >= entry.expiresAtMs) eventTickets.delete(key)
    }
  }

  function issueBootstrapCode(grantOptions?: { ttlMs?: number; code?: string }): BootstrapGrant {
    prune()
    const ttlMs = positiveInteger(grantOptions?.ttlMs, bootstrapTtlMs, 'ttlMs')
    let code: string
    if (grantOptions?.code !== undefined) {
      assertCodeShape(grantOptions.code)
      code = grantOptions.code
    } else {
      code = randomSecret()
    }
    const expiresAtMs = now() + ttlMs
    bootstrapCodes.set(hashSecret(code), { expiresAtMs })
    return { code, expiresAt: iso(expiresAtMs), expiresAtMs }
  }

  function exchangeBootstrapCode(code: unknown): AccessGrant | null {
    if (typeof code !== 'string') return null
    prune()
    const key = hashSecret(code)
    const entry = bootstrapCodes.get(key)
    if (!entry) return null
    // Consume before checking the clock boundary so an expired code can never be replayed.
    bootstrapCodes.delete(key)
    if (now() >= entry.expiresAtMs) return null

    const accessToken = randomSecret()
    const expiresAtMs = now() + accessTtlMs
    accessTokens.set(hashSecret(accessToken), { expiresAtMs })
    return { accessToken, expiresAt: iso(expiresAtMs) }
  }

  function verifyAccessToken(token: unknown): boolean {
    if (typeof token !== 'string' || token.length < 16 || token.length > 500) return false
    prune()
    const key = hashSecret(token)
    const entry = accessTokens.get(key)
    if (!entry) return false
    if (now() >= entry.expiresAtMs) {
      accessTokens.delete(key)
      return false
    }
    return true
  }

  function issueEventTicket(conversationId: string): EventTicketGrant {
    prune()
    const ticket = randomSecret()
    const expiresAtMs = now() + ticketTtlMs
    eventTickets.set(hashSecret(ticket), { conversationId, expiresAtMs })
    return { ticket, conversationId, expiresAt: iso(expiresAtMs) }
  }

  function consumeEventTicket(ticket: unknown, conversationId: unknown): boolean {
    if (typeof ticket !== 'string' || typeof conversationId !== 'string') return false
    prune()
    const key = hashSecret(ticket)
    const entry = eventTickets.get(key)
    if (!entry) return false
    if (now() >= entry.expiresAtMs) {
      eventTickets.delete(key)
      return false
    }
    // A ticket presented for another conversation is rejected without consuming it.
    if (entry.conversationId !== conversationId) return false
    eventTickets.delete(key)
    return true
  }

  function revokeAll(): void {
    bootstrapCodes.clear()
    accessTokens.clear()
    eventTickets.clear()
  }

  return {
    issueBootstrapCode,
    exchangeBootstrapCode,
    verifyAccessToken,
    issueEventTicket,
    consumeEventTicket,
    revokeAll,
  }
}
