import { timingSafeEqual } from 'crypto'

/**
 * Shared secret for the inbound webhooks Retell calls on Marissa's behalf.
 *
 * These three routes (send-followup, send-followup-sms, opt-out) had no
 * authentication of any kind. Anyone who knew the URL could send email from
 * the ReCapture domain, send SMS on the Twilio account at our cost, or write
 * opt-out rows against a client id of their choosing. The Authorization
 * headers already in those files are outbound credentials for Twilio, not
 * inbound checks.
 *
 * Enforced only once MARISSA_WEBHOOK_SECRET is set. Retell has to be sending
 * the header before this can reject anything, so the order is: add the custom
 * header in Retell first, then set the variable here. Until then the route
 * behaves exactly as it did and logs that it is open.
 *
 * Returns null when the request may proceed, or the response to send back.
 */
export function webhookAuthFailure(
  req: Request,
  label: string,
): { status: number; body: Record<string, unknown> } | null {
  const expected = process.env.MARISSA_WEBHOOK_SECRET
  if (!expected) {
    console.warn(
      `[${label}] MARISSA_WEBHOOK_SECRET is not set, so this endpoint accepts anyone. ` +
        'Set the custom header in Retell first, then add the variable here.',
    )
    return null
  }

  const provided = req.headers.get('x-recapture-webhook-secret') ?? ''
  // 404 rather than 401, so an unauthenticated probe cannot tell this route
  // apart from one that does not exist.
  const deny = { status: 404, body: { error: 'Not found' } }
  if (provided.length !== expected.length) return deny
  if (!timingSafeEqual(Buffer.from(provided), Buffer.from(expected))) return deny
  return null
}
