import { createHmac } from 'node:crypto'
import { expect, it } from 'vitest'
import { verifyWebhookSignature } from '../verifyWebhookSignature'

const SECRET = '0123456789abcdef'.repeat(4)
const TIMESTAMP = '1788652800'
const NOW = new Date('2026-09-06T00:00:00.000Z')
const RAW_BODY = '{"event":"PAYOUT_SUCCESSFUL","data":{"id":"tx-1"}}'

const sign = (rawBody: string): string => {
  return createHmac('sha256', SECRET)
    .update(`${TIMESTAMP}.${rawBody}`)
    .digest('hex')
}

it('verifies the exact raw webhook body with a constant-time-compatible digest', () => {
  expect(
    verifyWebhookSignature({
      rawBody: RAW_BODY,
      signature: sign(RAW_BODY),
      timestamp: TIMESTAMP,
      secret: SECRET,
      now: NOW,
    }),
  ).toBe(true)
})

it('accepts raw bytes without re-serializing the payload', () => {
  expect(
    verifyWebhookSignature({
      rawBody: new TextEncoder().encode(RAW_BODY),
      signature: sign(RAW_BODY),
      timestamp: TIMESTAMP,
      secret: SECRET,
      now: NOW,
    }),
  ).toBe(true)
})

it('rejects stale, malformed, and tampered webhook input', () => {
  const signature = sign(RAW_BODY)
  const common = {
    rawBody: RAW_BODY,
    timestamp: TIMESTAMP,
    secret: SECRET,
    now: NOW,
  }

  expect(
    verifyWebhookSignature({
      ...common,
      signature,
      now: new Date('2026-09-06T00:05:01.000Z'),
    }),
  ).toBe(false)
  expect(verifyWebhookSignature({ ...common, signature: 'not-hex' })).toBe(
    false,
  )
  expect(
    verifyWebhookSignature({
      ...common,
      rawBody: `${RAW_BODY} `,
      signature,
    }),
  ).toBe(false)
  expect(verifyWebhookSignature({ ...common, secret: '', signature })).toBe(
    false,
  )
})
