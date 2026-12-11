import { createClient } from '@supabase/supabase-js'
import { supabaseAdmin } from './supabase-admin'

/**
 * Proves the session behind a token is allowed to act on a lead.
 *
 * /api/leads/delete already did this correctly. Its two siblings did not:
 * /api/leads/disqualify and /api/lead-converted took a lead_id from the
 * request body and acted on it with the service-role client, with no
 * authentication at all, so row-level security did not apply either. A grep
 * for auth looked clean on both because the only token-shaped names in them
 * are meta_access_token and google_ads_refresh_token, which are outbound
 * credentials for the ad platforms.
 *
 * Both routes push to Meta and Google. Unauthenticated, anyone holding a lead
 * id could file conversions at a value of their choosing against a client's
 * pixel, or send zero-value disqualifications, and add real people to a
 * suppression audience. That corrupts the optimisation signal the product
 * exists to improve, and it spends the client's ad budget doing it.
 *
 * Admins pass, as they do in the delete route. Everyone else has to own the
 * client the lead belongs to.
 */
export type LeadAuth =
  | { ok: true; clientId: string }
  | { ok: false; status: number; error: string }

export async function authorizeLead(token: unknown, leadId: string): Promise<LeadAuth> {
  if (typeof token !== 'string' || !token) {
    return { ok: false, status: 401, error: 'Unauthorized' }
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { global: { headers: { Authorization: `Bearer ${token}` } } },
  )
  const { data: userData, error: userError } = await supabase.auth.getUser()
  if (userError || !userData?.user) {
    return { ok: false, status: 401, error: 'Unauthorized' }
  }
  const user = userData.user

  const { data: lead } = await supabaseAdmin
    .from('leads')
    .select('client_id')
    .eq('id', leadId)
    .maybeSingle()
  if (!lead) return { ok: false, status: 404, error: 'Lead not found' }

  const { data: me } = await supabaseAdmin
    .from('clients')
    .select('is_admin')
    .eq('user_id', user.id)
    .maybeSingle()
  if (me?.is_admin === true) return { ok: true, clientId: lead.client_id as string }

  const { data: owned } = await supabaseAdmin
    .from('clients')
    .select('id')
    .eq('id', lead.client_id)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!owned) return { ok: false, status: 403, error: 'Forbidden' }

  return { ok: true, clientId: lead.client_id as string }
}
