import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin as supabase } from '@/lib/supabase-admin'
import { checkInstall, CLIENT_FIELDS, WINDOW_DAYS, type HealthRow } from '@/lib/install-health'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 45

/**
 * One account's install health, for the Measurement Integrity panel.
 *
 * Authenticated by the caller's own key in a header. Never by an id in the
 * URL: that is what left the live visitor routes readable across tenants.
 *
 * The checks fetch the client's own site, so a cold call can take a few
 * seconds. Results are held briefly in memory to keep a dashboard that
 * polls from hammering the customer's web server.
 */

const TTL_MS = 10 * 60 * 1000
const cache = new Map<string, { at: number; row: HealthRow }>()

export async function GET(req: NextRequest) {
  const key = req.headers.get('x-recapture-key')
  if (!key) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: client, error } = await supabase
    .from('clients')
    .select(CLIENT_FIELDS)
    .eq('api_key', key)
    .maybeSingle()

  if (error) {
    return NextResponse.json({ error: 'Lookup failed' }, { status: 500 })
  }
  if (!client) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const id = (client as Record<string, unknown>).id as string
  const fresh = req.nextUrl.searchParams.get('refresh') === '1'
  const hit = cache.get(id)
  if (!fresh && hit && Date.now() - hit.at < TTL_MS) {
    return NextResponse.json({ cached: true, checked_at: new Date(hit.at).toISOString(), window_days: WINDOW_DAYS, ...hit.row })
  }

  const since = new Date(Date.now() - WINDOW_DAYS * 86400000).toISOString()
  const row = await checkInstall(client as Record<string, unknown>, since)
  cache.set(id, { at: Date.now(), row })

  return NextResponse.json({ cached: false, checked_at: new Date().toISOString(), window_days: WINDOW_DAYS, ...row })
}
