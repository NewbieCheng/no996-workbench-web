import test from 'node:test'
import assert from 'node:assert/strict'
import { createLocalAccess } from '../../../server/local/access.ts'

test('bootstrap codes are random, single-use and expire at the boundary', () => {
  let now = 1_700_000_000_000
  const access = createLocalAccess({
    now: () => now,
    bootstrapTtlMs: 60_000,
    accessTtlMs: 10_000,
    ticketTtlMs: 1_000,
  })
  const first = access.issueBootstrapCode()
  const second = access.issueBootstrapCode()
  assert.ok(first.code.length >= 16)
  assert.notEqual(first.code, second.code)
  assert.equal(first.expiresAt, new Date(now + 60_000).toISOString())

  // A wrong code is rejected without consuming the real one.
  assert.equal(access.exchangeBootstrapCode('x'.repeat(43)), null)
  const session = access.exchangeBootstrapCode(first.code)
  assert.ok(session)
  assert.notEqual(session.accessToken, first.code)
  assert.equal(session.expiresAt, new Date(now + 10_000).toISOString())
  assert.equal(access.verifyAccessToken(session.accessToken), true)

  // Replay of the same bootstrap code is rejected.
  assert.equal(access.exchangeBootstrapCode(first.code), null)

  // At exactly expiresAt the code is no longer valid.
  now += 60_000
  assert.equal(access.exchangeBootstrapCode(second.code), null)
  // An expired code is consumed and remains rejected even if the clock goes back.
  now -= 1_000
  assert.equal(access.exchangeBootstrapCode(second.code), null)
})

test('access tokens are instance secrets with their own expiry', () => {
  let now = 5_000_000
  const access = createLocalAccess({ now: () => now, accessTtlMs: 100, bootstrapTtlMs: 100 })
  const grant = access.issueBootstrapCode()
  const session = access.exchangeBootstrapCode(grant.code)
  assert.ok(session)
  assert.equal(access.verifyAccessToken(session.accessToken), true)
  assert.equal(access.verifyAccessToken(grant.code), false)
  assert.equal(access.verifyAccessToken('short'), false)
  assert.equal(access.verifyAccessToken(null), false)
  now += 99
  assert.equal(access.verifyAccessToken(session.accessToken), true)
  now += 1
  assert.equal(access.verifyAccessToken(session.accessToken), false)
  // Expired tokens are not revived by moving the clock back.
  now -= 100
  assert.equal(access.verifyAccessToken(session.accessToken), false)
})

test('event tickets are bound to a conversation, single-use and short lived', () => {
  let now = 9_000_000
  const access = createLocalAccess({ now: () => now, ticketTtlMs: 1_000 })
  const conversationA = '11111111-1111-4111-8111-111111111111'
  const conversationB = '22222222-2222-4222-8222-222222222222'
  const ticket = access.issueEventTicket(conversationA)
  assert.ok(ticket.ticket.length >= 16)
  assert.equal(ticket.conversationId, conversationA)
  assert.equal(ticket.expiresAt, new Date(now + 1_000).toISOString())

  // Presenting for another conversation is rejected without consuming the ticket.
  assert.equal(access.consumeEventTicket(ticket.ticket, conversationB), false)
  assert.equal(access.consumeEventTicket(ticket.ticket, conversationA), true)
  // Replay is rejected.
  assert.equal(access.consumeEventTicket(ticket.ticket, conversationA), false)
  assert.equal(access.consumeEventTicket('', conversationA), false)
  assert.equal(access.consumeEventTicket(ticket.ticket, null), false)

  const expiring = access.issueEventTicket(conversationA)
  now += 1_000
  assert.equal(access.consumeEventTicket(expiring.ticket, conversationA), false)
  now -= 1_000
  assert.equal(access.consumeEventTicket(expiring.ticket, conversationA), false)
})

test('fixed bootstrap codes are accepted with shape validation', () => {
  const access = createLocalAccess()
  assert.throws(() => access.issueBootstrapCode({ code: 'too-short' }), TypeError)
  assert.throws(() => access.issueBootstrapCode({ ttlMs: 0 }), TypeError)
  const fixed = access.issueBootstrapCode({ code: 'fixed-bootstrap-code-1234567890' })
  assert.equal(fixed.code, 'fixed-bootstrap-code-1234567890')
  const session = access.exchangeBootstrapCode(fixed.code)
  assert.ok(session)
  assert.equal(access.verifyAccessToken(session.accessToken), true)
})

test('revokeAll invalidates every secret and defaults produce long random values', () => {
  const access = createLocalAccess()
  const code = access.issueBootstrapCode()
  assert.ok(code.code.length >= 32)
  const session = access.exchangeBootstrapCode(code.code)
  assert.ok(session)
  const ticket = access.issueEventTicket('11111111-1111-4111-8111-111111111111')
  assert.ok(ticket.ticket.length >= 32)
  access.revokeAll()
  assert.equal(access.verifyAccessToken(session.accessToken), false)
  assert.equal(access.consumeEventTicket(ticket.ticket, '11111111-1111-4111-8111-111111111111'), false)
})
