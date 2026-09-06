import { createHmac, timingSafeEqual } from 'node:crypto'
import type { VerifyWebhookSignatureArgs } from './types'

const DEFAULT_TOLERANCE_SECONDS = 300
const HEX_SHA256_PATTERN = /^[a-f\d]{64}$/i

/**
 * Verifies an incoming Hodle webhook against its raw request body.
 * The raw bytes must be passed before JSON parsing or re-serialization.
 */
export const verifyWebhookSignature = (
  args: VerifyWebhookSignatureArgs,
): boolean => {
  const toleranceSeconds = args.toleranceSeconds ?? DEFAULT_TOLERANCE_SECONDS
  const nowInSeconds = Math.floor((args.now ?? new Date()).getTime() / 1_000)
  const sentAt = Number(args.timestamp)
  const timestampAge = Math.abs(nowInSeconds - sentAt)

  if (
    !args.secret ||
    toleranceSeconds < 0 ||
    !Number.isFinite(sentAt) ||
    !Number.isInteger(sentAt) ||
    timestampAge > toleranceSeconds ||
    !HEX_SHA256_PATTERN.test(args.signature)
  ) {
    return false
  }

  const expected = createHmac('sha256', args.secret)
    .update(`${args.timestamp}.`)
    .update(args.rawBody)
    .digest()
  const received = Buffer.from(args.signature, 'hex')

  if (received.length !== expected.length) {
    return false
  }

  return timingSafeEqual(expected, received)
}
