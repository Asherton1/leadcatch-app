/**
 * Whether an account may send data, in one place.
 *
 * client.active was the only check, and it never expires: ensureClient()
 * creates every row with active:true, and only the Stripe webhook ever sets it
 * false, on payment_failed and subscription.deleted. Both need a subscription
 * to exist, so an account that never reached checkout could not be switched
 * off. trial_ends_at existed but only drove reminder emails.
 *
 * Checked against the real data on 11 Dec 2026: all six accounts had no
 * subscription and no trial, so enforcing without a comp list would have cut
 * off every user including real ones. ENTITLEMENT_COMPED_EMAILS is how an
 * account is kept working without pretending it has a trial that ends. It is
 * an environment variable rather than a column so that comping somebody is a
 * change in Vercel, not a migration.
 *
 * TRACK_ENTITLEMENT: 'shadow' (default) logs what it would reject and lets the
 * request through, 'enforce' rejects, 'off' skips the check.
 */
export type EntitlementMode = 'off' | 'shadow' | 'enforce'

export interface EntitlementRow {
  id?: string
  email?: string | null
  stripe_subscription_id?: string | null
  trial_ends_at?: string | null
}

export function entitlementMode(): EntitlementMode {
  const m = process.env.TRACK_ENTITLEMENT
  return m === 'off' || m === 'enforce' ? m : 'shadow'
}

function comped(): Set<string> {
  return new Set(
    (process.env.ENTITLEMENT_COMPED_EMAILS ?? '')
      .split(',')
      .map(s => s.trim().toLowerCase())
      .filter(Boolean),
  )
}

export function isEntitled(client: EntitlementRow, now: number = Date.now()): boolean {
  const email = client.email?.trim().toLowerCase()
  if (email && comped().has(email)) return true
  // A paid webhook clears the trial deadline. A subscription ID can still describe an expired trial.
  if (client.stripe_subscription_id && !client.trial_ends_at) return true
  if (!client.trial_ends_at) return false
  const ends = new Date(client.trial_ends_at).getTime()
  return Number.isFinite(ends) && ends > now
}

/**
 * Null when the request may proceed. Otherwise the response to return.
 * In shadow mode this always returns null, after logging what it would have
 * rejected, so the logs can be read before anything is actually refused.
 */
export function entitlementFailure(
  client: EntitlementRow,
  label: string,
): { status: number; body: Record<string, unknown> } | null {
  const mode = entitlementMode()
  if (mode === 'off') return null
  if (isEntitled(client)) return null

  if (mode === 'enforce' || client.trial_ends_at) {
    return { status: 402, body: { error: 'Subscription required', code: 'subscription_required' } }
  }
  console.warn(`[${label}] entitlement: would reject`, {
    clientId: client.id,
    email: client.email,
    hasSubscription: Boolean(client.stripe_subscription_id),
    trialEndsAt: client.trial_ends_at,
  })
  return null
}
