import { createHmac, timingSafeEqual } from 'crypto'

/**
 * One-click unsubscribe tokens, signed and verified in one place.
 *
 * The signing and verifying halves used to live in two files, lib/email.ts and
 * app/api/unsubscribe/route.ts, each falling back to the string
 * 'recapture-fallback-secret-change-me' when no secret was configured. That
 * literal is committed, so anyone reading the repository could forge a token
 * for any lead id and unsubscribe addresses that were never theirs. A secret
 * that is public is not a secret, and a fallback that says change-me was never
 * meant to survive. There is now no fallback: with nothing configured, no
 * token is valid and none can be minted.
 *
 * CRON_SECRET has to be set for the scheduled jobs to run at all, so removing
 * the fallback does not change how this behaves in production.
 */
function secret(): string | null {
  return process.env.UNSUBSCRIBE_SECRET || process.env.CRON_SECRET || null
}

function sign(leadId: string, key: string): string {
  return createHmac('sha256', key).update(leadId).digest('hex').slice(0, 16)
}

/** Token for a lead's unsubscribe link, or null when no secret is configured. */
export function signUnsubscribeToken(leadId: string): string | null {
  const key = secret()
  if (!key) {
    console.error('[unsubscribe] no UNSUBSCRIBE_SECRET or CRON_SECRET set; cannot sign a token')
    return null
  }
  return `${leadId}.${sign(leadId, key)}`
}

/** The lead id a token vouches for, or null if it does not verify. */
export function verifyUnsubscribeToken(token: string): string | null {
  const key = secret()
  if (!key) {
    console.error('[unsubscribe] no UNSUBSCRIBE_SECRET or CRON_SECRET set; refusing every token')
    return null
  }
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [leadId, sig] = parts
  const expected = sign(leadId, key)
  if (sig.length !== expected.length) return null
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null
  return leadId
}
