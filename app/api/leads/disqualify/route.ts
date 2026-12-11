import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { authorizeLead } from '@/lib/lead-auth'
import { sendMetaConversion, sendGoogleAdjustment } from '@/lib/ad-conversions'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * Marks a lead as junk and tells the ad platforms.
 *
 * Every tool in this category only ever sends positive signal, so the platforms
 * keep optimising toward whatever produced the bad leads as well as the good
 * ones. This sends the same person back with a value of zero and a disqualified
 * flag, so value-based optimisation learns the pattern is worthless.
 */
export async function POST(request: NextRequest) {
  try {
    const { lead_id, reason, undo, token } = await request.json()
    if (!lead_id) {
      return NextResponse.json({ ok: false, error: 'lead_id required' }, { status: 400 })
    }

    // This route sends conversions to Meta and Google. It took a lead_id and
    // nothing else, so anyone holding one could file signal against a client's
    // pixel. The caller now has to own the lead.
    const auth = await authorizeLead(token, lead_id)
    if (!auth.ok) {
      return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status })
    }

    const { data: lead } = await supabaseAdmin
      .from('leads')
      .select('id, client_id, email, phone, name, session_id, disqualified_at, exclusion_sent_at, google_conversion_sent, google_conversion_sent_at, gclid')
      .eq('id', lead_id)
      .maybeSingle()

    if (!lead) {
      return NextResponse.json({ ok: false, error: 'not found' }, { status: 404 })
    }

    // Undo just clears the flags. We cannot unsend a signal, but we stop
    // counting it and never send it again.
    if (undo) {
      await supabaseAdmin
        .from('leads')
        .update({ disqualified_at: null, disqualified_reason: null })
        .eq('id', lead_id)
      return NextResponse.json({ ok: true, disqualified: false })
    }

    await supabaseAdmin
      .from('leads')
      .update({
        disqualified_at: new Date().toISOString(),
        disqualified_reason: (reason as string) ?? 'marked_by_client',
      })
      .eq('id', lead_id)

    // Only ever send once per lead.
    if (lead.exclusion_sent_at) {
      return NextResponse.json({ ok: true, disqualified: true, signal: 'already_sent' })
    }

    const { data: client } = await supabaseAdmin
      .from('clients')
      .select('meta_capi_enabled, meta_pixel_id, meta_access_token, meta_test_event_code, exclusion_signals_enabled, google_ads_enabled, google_ads_customer_id, google_ads_conversion_id, google_ads_conversion_label, google_ads_refresh_token')
      .eq('id', lead.client_id)
      .maybeSingle()

    let sent = false

    if (
      client?.exclusion_signals_enabled !== false &&
      client?.meta_capi_enabled &&
      client?.meta_pixel_id &&
      client?.meta_access_token
    ) {
      try {
        await sendMetaConversion({
          pixelId: client.meta_pixel_id,
          accessToken: client.meta_access_token,
          testEventCode: client.meta_test_event_code,
          leadEmail: lead.email,
          leadPhone: lead.phone,
          leadName: lead.name,
          estimatedValue: 0,
          sessionId: lead.session_id,
          eventName: 'DisqualifiedLead',
        })
        sent = true
      } catch (e) {
        console.error('[exclusion] meta dispatch failed:', e)
      }
    }

    // Google is the stronger half. A RETRACTION removes the conversion outright
    // rather than just devaluing it, so Smart Bidding stops counting it as a win.
    let retracted = false
    if (
      client?.exclusion_signals_enabled !== false &&
      client?.google_ads_enabled &&
      client?.google_ads_customer_id &&
      client?.google_ads_refresh_token &&
      lead.google_conversion_sent &&
      lead.google_conversion_sent_at
    ) {
      try {
        const r = await sendGoogleAdjustment({
          customerId: client.google_ads_customer_id,
          refreshToken: client.google_ads_refresh_token,
          conversionId: client.google_ads_conversion_id,
          conversionLabel: client.google_ads_conversion_label,
          leadEmail: lead.email,
          leadPhone: lead.phone,
          gclid: lead.gclid ?? null,
          originalConversionAt: lead.google_conversion_sent_at,
        })
        retracted = r.success === true
      } catch (e) {
        console.error('[exclusion] google adjustment failed:', e)
      }
    }

    if (sent || retracted) {
      await supabaseAdmin
        .from('leads')
        .update({
          exclusion_sent_at: new Date().toISOString(),
          ...(retracted ? { google_adjustment_sent_at: new Date().toISOString() } : {}),
        })
        .eq('id', lead_id)
    }

    return NextResponse.json({ ok: true, disqualified: true, meta: sent, google: retracted })
  } catch (e) {
    console.error('[exclusion] handler error:', e)
    return NextResponse.json({ ok: false, error: 'server error' }, { status: 500 })
  }
}
