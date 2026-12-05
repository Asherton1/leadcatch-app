import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin as supabase } from '@/lib/supabase-admin'

// Resolve the account from the caller's own key instead of trusting a
// client_id in the URL. This route previously accepted a bare client_id with
// no authentication of any kind, so anyone holding or guessing an account's
// UUID could read that account's live visitor stream: page URLs, referrers,
// user agents, city and region, UTMs and the visitor's event history. The
// UUID is visible in the dashboard and is not secret-grade. On a product
// sold with a BAA that is a cross-tenant exposure, not an untidiness.
async function resolveClient(req: NextRequest): Promise<string | null> {
  const key = req.headers.get('x-recapture-key') || req.nextUrl.searchParams.get('api_key')
  if (!key) return null
  const { data, error } = await supabase
    .from('clients')
    .select('id')
    .eq('api_key', key)
    .maybeSingle()
  if (error || !data) return null
  return (data as { id: string }).id
}

export async function GET(req: NextRequest) {
  try {
    const clientId = await resolveClient(req)
    if (!clientId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const twoMinAgo = new Date(Date.now() - 30 * 1000).toISOString()

    const { count, error } = await supabase
      .from('visitors')
      .select('id', { count: 'exact', head: true })
      .eq('client_id', clientId)
      .gte('last_ping_at', twoMinAgo)

    if (error) {
      console.error('live-visitors error:', error)
      return NextResponse.json({ live_visitors: 0 }, { status: 200 })
    }

    return NextResponse.json({ live_visitors: count || 0 })
  } catch (err) {
    console.error('live-visitors exception:', err)
    return NextResponse.json({ live_visitors: 0 }, { status: 200 })
  }
}
